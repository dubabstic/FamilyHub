import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as batch from "@/modules/batch/service";
import * as children from "@/modules/children/service";
import * as meals from "@/modules/meals/service";
import * as shopping from "@/modules/shopping/service";
import { closeDb } from "@/server/db/client";
import { adminPool, resetDatabase } from "../support/db";
import { createFamily, type Family } from "../support/families";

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

/** Purée pour 4 portions de 150 g. */
async function puree(family: Family) {
  const recipe = await meals.createRecipe(family.ctx, {
    name: "Purée carotte-patate",
    servings: "4",
    forBaby: true,
    moment: "meal",
    portionSize: "150",
    portionUnit: "g",
  });
  await meals.addIngredient(family.ctx, recipe.id, { name: "Carottes", quantity: "400", unit: "g", category: "fruits_legumes" });
  await meals.addIngredient(family.ctx, recipe.id, { name: "Pommes de terre", quantity: "200", unit: "g", category: "fruits_legumes" });
  await meals.addIngredient(family.ctx, recipe.id, { name: "Beurre", category: "frais" });
  return recipe;
}

describe("recettes : infos de portion", () => {
  it("enregistre recette bébé, moment et taille de portion ; les recettes existantes gardent les valeurs par défaut", async () => {
    const r = await puree(a);
    const full = await meals.getRecipe(a.ctx, r.id);
    expect([full.forBaby, full.moment, full.portionSize, full.portionUnit]).toEqual([true, "meal", 150, "g"]);
    const plain = await meals.createRecipe(a.ctx, { name: "Crêpes" });
    expect([plain.forBaby, plain.moment, plain.portionSize]).toEqual([false, "meal", null]);
    const list = await meals.listRecipesWithIngredients(a.ctx);
    expect(list[0]!.name).toBe("Purée carotte-patate"); // recettes bébé d'abord
    expect(list[0]!.ingredients).toHaveLength(3);
  });
});

describe("sessions de batch cooking", () => {
  it("crée un lot repas au frigo et un au congélateur, pour un enfant, avec les infos de la recette", async () => {
    const r = await puree(a);
    const lea = await children.createChild(a.ctx, { firstName: "Léa", birthDate: "2025-06-01" });
    const { lots, shopping: added } = await batch.createSession(a.ctx, {
      recipeId: r.id,
      moment: "meal",
      fridgePortions: 2,
      freezerPortions: 4,
      preparedOn: "2026-12-16",
      childIds: [lea.id],
    });
    expect(added).toBeNull();
    expect(lots.map((l) => [l.storage, l.portionsMade, l.portionsLeft, l.label, l.portionSize])).toEqual([
      ["fridge", 2, 2, "Purée carotte-patate", 150],
      ["freezer", 4, 4, "Purée carotte-patate", 150],
    ]);
    const listed = await batch.listLots(a.ctx);
    expect(listed.map((l) => l.children.map((c) => c.name))).toEqual([["Léa"], ["Léa"]]);
  });

  it("goûter en texte libre ; refuse une session vide ou sans portion", async () => {
    const { lots } = await batch.createSession(a.ctx, {
      label: "Compote pomme-poire",
      moment: "snack",
      freezerPortions: "4",
      preparedOn: "2026-12-16",
    });
    expect(lots[0]!.moment).toBe("snack");
    await expect(batch.createSession(a.ctx, { moment: "meal", fridgePortions: 2, preparedOn: "2026-12-16" })).rejects.toThrow();
    await expect(batch.createSession(a.ctx, { label: "X", moment: "meal", preparedOn: "2026-12-16" })).rejects.toThrow();
    await expect(
      batch.createSession(a.ctx, { label: "X", moment: "meal", fridgePortions: 101, preparedOn: "2026-12-16" }),
    ).rejects.toThrow();
  });

  it("envoie les ingrédients recalculés pour toutes les portions (6 portions d'une recette pour 4 → ×1,5)", async () => {
    const r = await puree(a);
    const [list] = await shopping.listLists(a.ctx);
    const { shopping: added } = await batch.createSession(a.ctx, {
      recipeId: r.id,
      moment: "meal",
      fridgePortions: 2,
      freezerPortions: 4,
      preparedOn: "2026-12-16",
      shoppingListId: list!.id,
    });
    expect(added).toEqual({ added: 3, skipped: 0 });
    const items = (await shopping.getList(a.ctx, list!.id)).items;
    expect(items.map((i) => [i.name, i.quantity, i.unit])).toEqual([
      ["Carottes", 600, "g"],
      ["Pommes de terre", 300, "g"],
      ["Beurre", null, null],
    ]);
    // Une seconde fois : les articles déjà présents et non cochés ne sont pas doublés.
    expect(await shopping.addRecipeToList(a.ctx, list!.id, r.id, 2)).toEqual({ added: 0, skipped: 3 });
  });
});

describe("servir une portion", () => {
  it("décompte jusqu'à 0, refuse au-delà, et +1 corrige sans dépasser le total", async () => {
    const { lots } = await batch.createSession(a.ctx, { label: "Compote", moment: "snack", fridgePortions: 2, preparedOn: "2026-12-16" });
    const lot = lots[0]!;
    expect((await batch.servePortion(a.ctx, lot.id)).portionsLeft).toBe(1);
    expect((await batch.servePortion(a.ctx, lot.id)).portionsLeft).toBe(0);
    await expect(batch.servePortion(a.ctx, lot.id)).rejects.toThrow("plus de portion");
    expect((await batch.givePortionBack(a.ctx, lot.id)).portionsLeft).toBe(1);
    await batch.givePortionBack(a.ctx, lot.id);
    await expect(batch.givePortionBack(a.ctx, lot.id)).rejects.toThrow("complet");
  });

  it("ajoute le repas servi au planning, pour les enfants du lot (ligne Bébé)", async () => {
    const r = await puree(a);
    const lea = await children.createChild(a.ctx, { firstName: "Léa", birthDate: "2025-06-01" });
    const { lots } = await batch.createSession(a.ctx, {
      recipeId: r.id,
      moment: "meal",
      fridgePortions: 3,
      preparedOn: "2026-12-15",
      childIds: [lea.id],
    });
    await batch.servePortion(a.ctx, lots[0]!.id, { plan: { day: "2026-12-16", slot: "lunch" } });
    const [entry] = await meals.listMealPlan(a.ctx, "2026-12-16", 1);
    expect([entry!.slot, entry!.label, entry!.recipeId, entry!.forAdults]).toEqual(["lunch", "Purée carotte-patate", r.id, false]);
    expect(entry!.children.map((c) => c.name)).toEqual(["Léa"]);
  });

  it("déplace, supprime, vide les lots terminés ; supprimer la recette garde le lot", async () => {
    const r = await puree(a);
    const { lots } = await batch.createSession(a.ctx, { recipeId: r.id, moment: "meal", freezerPortions: 1, fridgePortions: 1, preparedOn: "2026-12-16" });
    await batch.moveLot(a.ctx, lots[1]!.id, "fridge");
    await batch.servePortion(a.ctx, lots[0]!.id);
    await meals.deleteRecipe(a.ctx, r.id);
    let listed = await batch.listLots(a.ctx);
    expect(listed.map((l) => [l.storage, l.portionsLeft, l.recipeId, l.label])).toEqual([
      ["fridge", 0, null, "Purée carotte-patate"],
      ["fridge", 1, null, "Purée carotte-patate"],
    ]);
    expect(await batch.clearFinishedLots(a.ctx)).toBe(1);
    await batch.deleteLot(a.ctx, lots[1]!.id);
    listed = await batch.listLots(a.ctx);
    expect(listed).toEqual([]);
    await expect(batch.moveLot(a.ctx, lots[1]!.id, "attic")).rejects.toThrow();
  });
});

describe("isolation entre foyers", () => {
  it("un autre foyer ne voit, ne sert, ne déplace ni ne supprime jamais les lots", async () => {
    const r = await puree(a);
    const lea = await children.createChild(a.ctx, { firstName: "Léa", birthDate: "2025-06-01" });
    const { lots } = await batch.createSession(a.ctx, { recipeId: r.id, moment: "meal", fridgePortions: 3, preparedOn: "2026-12-16", childIds: [lea.id] });
    const id = lots[0]!.id;
    expect(await batch.listLots(b.ctx)).toEqual([]);
    await expect(batch.servePortion(b.ctx, id)).rejects.toThrow("introuvable");
    await expect(batch.givePortionBack(b.ctx, id)).rejects.toThrow("introuvable");
    await expect(batch.moveLot(b.ctx, id, "freezer")).rejects.toThrow("introuvable");
    await expect(batch.deleteLot(b.ctx, id)).rejects.toThrow("introuvable");
    expect(await batch.clearFinishedLots(b.ctx)).toBe(0);
    // Ni la recette ni l'enfant du foyer A ne sont utilisables depuis le foyer B.
    await expect(batch.createSession(b.ctx, { recipeId: r.id, moment: "meal", fridgePortions: 1, preparedOn: "2026-12-16" })).rejects.toThrow();
    await expect(
      batch.createSession(b.ctx, { label: "X", moment: "meal", fridgePortions: 1, preparedOn: "2026-12-16", childIds: [lea.id] }),
    ).rejects.toThrow();
    const [listB] = await shopping.listLists(b.ctx);
    await expect(shopping.addRecipeToList(b.ctx, listB!.id, r.id, 2)).rejects.toThrow("introuvable");
    const [listA] = await shopping.listLists(a.ctx);
    await expect(shopping.addRecipeToList(b.ctx, listA!.id, r.id, 2)).rejects.toThrow("introuvable");
    expect((await batch.listLots(a.ctx))[0]!.portionsLeft).toBe(3);
  });

  it("un accompagnant voit les lots mais ne peut pas les modifier", async () => {
    const { lots } = await batch.createSession(a.ctx, { label: "Compote", moment: "snack", fridgePortions: 2, preparedOn: "2026-12-16" });
    const caregiver = { ...a.ctx, role: "caregiver" as const };
    expect(await batch.listLots(caregiver)).toHaveLength(1);
    await expect(batch.servePortion(caregiver, lots[0]!.id)).rejects.toThrow();
  });
});
