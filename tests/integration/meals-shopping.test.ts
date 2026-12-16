import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as children from "@/modules/children/service";
import * as meals from "@/modules/meals/service";
import * as shopping from "@/modules/shopping/service";
import { closeDb } from "@/server/db/client";
import { adminPool, resetDatabase } from "../support/db";
import { addParent, createFamily, type Family } from "../support/families";

let a: Family;
let b: Family;

beforeEach(async () => {
  await resetDatabase();
  a = await createFamily("A");
  b = await createFamily("B");
});
afterAll(async () => {
  await closeDb();
  await adminPool.end();
});

async function crepes(family: Family) {
  const recipe = await meals.createRecipe(family.ctx, { name: "Crêpes", servings: "4", prepMinutes: "20" });
  await meals.addIngredient(family.ctx, recipe.id, { name: "Farine", quantity: "250", unit: "g", category: "epicerie" });
  await meals.addIngredient(family.ctx, recipe.id, { name: "Lait", quantity: "0,5", unit: "l", category: "frais" });
  await meals.addIngredient(family.ctx, recipe.id, { name: "Œufs", quantity: "3", category: "frais" });
  return recipe;
}

describe("recettes", () => {
  it("création avec ingrédients ; favoris en tête de liste", async () => {
    const c = await crepes(a);
    await meals.createRecipe(a.ctx, { name: "Ananas rôti" });
    expect((await meals.listRecipes(a.ctx)).map((r) => r.name)).toEqual(["Ananas rôti", "Crêpes"]);
    await meals.setFavorite(a.ctx, c.id, true);
    expect((await meals.listRecipes(a.ctx)).map((r) => r.name)).toEqual(["Crêpes", "Ananas rôti"]);
    const full = await meals.getRecipe(a.ctx, c.id);
    expect(full.servings).toBe(4);
    expect(full.ingredients.map((i) => [i.name, i.quantity, i.unit])).toEqual([
      ["Farine", 250, "g"],
      ["Lait", 0.5, "l"],
      ["Œufs", 3, null],
    ]);
  });

  it("refuse les valeurs invalides", async () => {
    await expect(meals.createRecipe(a.ctx, { name: "" })).rejects.toThrow();
    await expect(meals.createRecipe(a.ctx, { name: "X", servings: "0" })).rejects.toThrow();
    const r = await meals.createRecipe(a.ctx, { name: "X" });
    await expect(meals.addIngredient(a.ctx, r.id, { name: "Sel", quantity: "-1" })).rejects.toThrow();
    await expect(meals.addIngredient(a.ctx, r.id, { name: "Sel", category: "inconnu" as "autre" })).rejects.toThrow();
  });
});

describe("planning des repas", () => {
  it("planifie une recette ou un texte libre, avec enfants ; garde le nom si la recette est supprimée", async () => {
    const c = await crepes(a);
    const lea = await children.createChild(a.ctx, { firstName: "Léa", birthDate: "2024-01-01" });
    await meals.planMeal(a.ctx, { day: "2026-12-16", slot: "dinner", recipeId: c.id, childIds: [lea.id] });
    await meals.planMeal(a.ctx, { day: "2026-12-15", slot: "lunch", label: "Restes", forAdults: true });
    await expect(meals.planMeal(a.ctx, { day: "2026-12-15", slot: "lunch" })).rejects.toThrow();
    // Un repas est toujours pour quelqu'un : les adultes, un enfant, ou les deux.
    await expect(meals.planMeal(a.ctx, { day: "2026-12-15", slot: "lunch", label: "Personne" })).rejects.toThrow();

    const plan = await meals.listMealPlan(a.ctx, "2026-12-14");
    expect(plan.map((e) => [e.day, e.label])).toEqual([
      ["2026-12-15", "Restes"],
      ["2026-12-16", "Crêpes"],
    ]);
    expect(plan[1]!.children.map((x) => x.name)).toEqual(["Léa"]);
    expect(plan.map((e) => e.forAdults)).toEqual([true, false]);

    await meals.deleteRecipe(a.ctx, c.id);
    const after = await meals.listMealPlan(a.ctx, "2026-12-14");
    expect(after[1]).toMatchObject({ label: "Crêpes", recipeId: null });
  });
});

describe("liste de courses", () => {
  it("une liste « Courses » est créée d'office ; ajout, cocher par l'autre parent, retirer les cochés", async () => {
    const [list] = await shopping.listLists(a.ctx);
    expect(list!.name).toBe("Courses");
    const bob = await addParent(a, "Bob");
    const pain = await shopping.addItem(a.ctx, list!.id, { text: "Pain" });
    await shopping.addItem(a.ctx, list!.id, { text: "Couches" });

    await shopping.setChecked(bob.ctx, pain.id, true);
    let full = await shopping.getList(a.ctx, list!.id);
    expect(full.items.find((i) => i.name === "Pain")).toMatchObject({ checkedByName: "Bob" });

    await shopping.setChecked(a.ctx, pain.id, false);
    await shopping.setChecked(a.ctx, pain.id, true);
    expect(await shopping.clearChecked(a.ctx, list!.id)).toBe(1);
    full = await shopping.getList(a.ctx, list!.id);
    expect(full.items.map((i) => i.name)).toEqual(["Couches"]);

    // L'autre parent a supprimé l'article entre-temps : message clair, pas d'erreur obscure.
    await expect(shopping.setChecked(bob.ctx, pain.id, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("lit la quantité dans le texte, devine le rayon et retient les corrections du foyer", async () => {
    const [list] = await shopping.listLists(a.ctx);
    const oignons = await shopping.addItem(a.ctx, list!.id, { text: "2 oignons" });
    expect(oignons).toMatchObject({ name: "oignons", quantity: 2, unit: null, category: "fruits_legumes" });
    expect(await shopping.addItem(a.ctx, list!.id, { text: "essuie-tout" })).toMatchObject({
      name: "essuie-tout",
      quantity: 1,
      category: "hygiene",
    });
    const mie = await shopping.addItem(a.ctx, list!.id, { text: "Pain de mie" });
    expect(mie.category).toBe("boulangerie");

    // Correction à la main : le rayon et le texte changent, et la correction est retenue.
    await shopping.updateItem(a.ctx, mie.id, { text: "2 pains de mie", category: "epicerie" });
    const items = (await shopping.getList(a.ctx, list!.id)).items;
    expect(items.find((i) => i.id === mie.id)).toMatchObject({ name: "pains de mie", quantity: 2, category: "epicerie" });
    expect((await shopping.addItem(a.ctx, list!.id, { text: "pain de mie" })).category).toBe("epicerie");

    // Le foyer B n'est pas concerné par la correction de A.
    const [listB] = await shopping.listLists(b.ctx);
    expect((await shopping.addItem(b.ctx, listB!.id, { text: "pain de mie" })).category).toBe("boulangerie");

    // Changer seulement le texte ne crée pas de souvenir.
    await shopping.updateItem(a.ctx, oignons.id, { text: "3 oignons rouges", category: "fruits_legumes" });
    expect((await shopping.getList(a.ctx, list!.id)).items.find((i) => i.id === oignons.id)).toMatchObject({
      name: "oignons rouges",
      quantity: 3,
    });
    await expect(shopping.updateItem(b.ctx, oignons.id, { text: "x", category: "autre" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(shopping.addItem(a.ctx, list!.id, { text: "   " })).rejects.toBeTruthy();
  });

  it("génère la liste depuis les menus : additionne, ignore ce qui est déjà dans la liste", async () => {
    const c = await crepes(a);
    await meals.planMeal(a.ctx, { day: "2026-12-15", slot: "dinner", recipeId: c.id, forAdults: true });
    await meals.planMeal(a.ctx, { day: "2026-12-17", slot: "snack", recipeId: c.id, forAdults: true });
    await meals.planMeal(a.ctx, { day: "2026-12-30", slot: "dinner", recipeId: c.id, forAdults: true }); // hors période
    await meals.planMeal(a.ctx, { day: "2026-12-16", slot: "lunch", label: "Pique-nique", forAdults: true });
    const [list] = await shopping.listLists(a.ctx);
    await shopping.addItem(a.ctx, list!.id, { text: "1 l lait" });

    const result = await shopping.generateFromMealPlan(a.ctx, list!.id, { fromDay: "2026-12-14", toDay: "2026-12-20" });
    expect(result).toEqual({ added: 2, skipped: 1, meals: 3 });
    const items = (await shopping.getList(a.ctx, list!.id)).items;
    expect(items.map((i) => [i.name, i.quantity, i.unit, i.fromMealPlan])).toEqual([
      ["lait", 1, "l", false],
      ["Farine", 500, "g", true],
      ["Œufs", 6, null, true],
    ]);

    const again = await shopping.generateFromMealPlan(a.ctx, list!.id, { fromDay: "2026-12-14", toDay: "2026-12-20" });
    expect(again.added).toBe(0);
  });
});

describe("isolation entre foyers", () => {
  it("recettes, planning et listes de B sont invisibles et intouchables pour A", async () => {
    const cB = await crepes(b);
    await meals.planMeal(b.ctx, { day: "2026-12-15", slot: "dinner", recipeId: cB.id, forAdults: true });
    const [listB] = await shopping.listLists(b.ctx);
    const itemB = await shopping.addItem(b.ctx, listB!.id, { text: "Pain" });

    expect(await meals.listRecipes(a.ctx)).toHaveLength(0);
    expect(await meals.listMealPlan(a.ctx, "2026-12-14")).toHaveLength(0);
    await expect(meals.getRecipe(a.ctx, cB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(meals.addIngredient(a.ctx, cB.id, { name: "Intrus" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(meals.deleteRecipe(a.ctx, cB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(meals.planMeal(a.ctx, { day: "2026-12-15", slot: "lunch", recipeId: cB.id, forAdults: true })).rejects.toMatchObject({
      code: "VALIDATION",
    });

    const listsA = await shopping.listLists(a.ctx);
    expect(listsA.map((l) => l.id)).not.toContain(listB!.id);
    await expect(shopping.getList(a.ctx, listB!.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(shopping.addItem(a.ctx, listB!.id, { text: "Intrus" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(shopping.setChecked(a.ctx, itemB.id, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(shopping.deleteItem(a.ctx, itemB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      shopping.generateFromMealPlan(a.ctx, listB!.id, { fromDay: "2026-12-14", toDay: "2026-12-20" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    // Les menus de B ne remplissent jamais une liste de A.
    const result = await shopping.generateFromMealPlan(a.ctx, listsA[0]!.id, { fromDay: "2026-12-14", toDay: "2026-12-20" });
    expect(result).toEqual({ added: 0, skipped: 0, meals: 0 });
    expect((await shopping.getList(b.ctx, listB!.id)).items).toHaveLength(1);
  });
});
