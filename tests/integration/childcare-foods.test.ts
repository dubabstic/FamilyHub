import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as childcare from "@/modules/childcare/service";
import { runSentence } from "@/modules/childcare/labels";
import * as children from "@/modules/children/service";
import * as households from "@/modules/households/service";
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

const newChild = (family: Family, firstName: string) =>
  children.createChild(family.ctx, { firstName, birthDate: "2025-06-01" });
const foodIds = async (family: Family, ...names: string[]) => {
  const foods = await meals.listFoods(family.ctx);
  return names.map((name) => foods.find((f) => f.name === name)!.id);
};

describe("semaine de crèche", () => {
  it("choisit, change et vide un trajet ; les deux parents voient la même chose", async () => {
    const bob = await addParent(a, "Bob");
    const tom = await newChild(a, "Tom");
    const run = { childId: tom.id, day: "2026-12-15", kind: "drop_off" as const };
    await childcare.setRun(a.ctx, { ...run, memberId: a.ctx.memberId });
    await childcare.setRun(a.ctx, { ...run, kind: "pick_up", memberId: a.ctx.memberId });
    await childcare.setRun(bob.ctx, { ...run, memberId: bob.ctx.memberId });
    expect((await childcare.listRuns(a.ctx, "2026-12-14", 7)).map(runSentence)).toEqual([
      "Bob va déposer Tom à la crèche",
      "A va rechercher Tom à la crèche",
    ]);
    await childcare.setRun(a.ctx, { ...run, memberId: null });
    expect(await childcare.listRuns(bob.ctx, "2026-12-14", 7)).toHaveLength(1);
  });

  it("reprend la semaine précédente sans remplacer ce qui est déjà choisi", async () => {
    const bob = await addParent(a, "Bob");
    const tom = await newChild(a, "Tom");
    const copy = { childId: tom.id, monday: "2026-12-21" };
    await expect(childcare.copyPreviousWeek(a.ctx, copy)).rejects.toMatchObject({ code: "VALIDATION" });
    for (const day of ["2026-12-14", "2026-12-15"]) {
      await childcare.setRun(a.ctx, { childId: tom.id, day, kind: "drop_off", memberId: a.ctx.memberId });
    }
    await childcare.setRun(a.ctx, { childId: tom.id, day: "2026-12-21", kind: "drop_off", memberId: bob.ctx.memberId });
    expect(await childcare.copyPreviousWeek(a.ctx, copy)).toBe(1);
    const week = await childcare.listRuns(a.ctx, "2026-12-21", 5);
    expect(week.map((r) => [r.day, r.memberName])).toEqual([
      ["2026-12-21", "Bob"],
      ["2026-12-22", "A"],
    ]);
  });

  it("reste dans le foyer : ni enfant, ni membre, ni lecture d'une autre famille", async () => {
    const tom = await newChild(a, "Tom");
    const lea = await newChild(b, "Léa");
    const run = { day: "2026-12-15", kind: "drop_off" as const };
    await expect(
      childcare.setRun(a.ctx, { ...run, childId: lea.id, memberId: a.ctx.memberId }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(
      childcare.setRun(a.ctx, { ...run, childId: tom.id, memberId: b.ctx.memberId }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await childcare.setRun(a.ctx, { ...run, childId: tom.id, memberId: a.ctx.memberId });
    expect(await childcare.listRuns(b.ctx, "2026-12-14", 7)).toEqual([]);
    await childcare.setRun(b.ctx, { ...run, childId: tom.id, memberId: null });
    expect(await childcare.listRuns(a.ctx, "2026-12-14", 7)).toHaveLength(1);
  });

  it("les trajets d'un parent retiré du foyer disparaissent", async () => {
    const bob = await addParent(a, "Bob");
    const tom = await newChild(a, "Tom");
    await childcare.setRun(a.ctx, { childId: tom.id, day: "2026-12-15", kind: "pick_up", memberId: bob.ctx.memberId });
    await households.removeMember(a.ctx, bob.ctx.memberId);
    expect(await childcare.listRuns(a.ctx, "2026-12-14", 7)).toEqual([]);
  });
});

describe("composer un repas", () => {
  it("crée la liste de départ une seule fois, même ouverte deux fois en même temps", async () => {
    const [first] = await Promise.all([meals.listFoods(a.ctx), meals.listFoods(a.ctx)]);
    expect(first).toHaveLength(34);
    expect(await meals.listFoods(a.ctx)).toHaveLength(34);
  });

  it("ajoute le repas au planning avec son nom, et ses aliments aux courses", async () => {
    const tom = await newChild(a, "Tom");
    const ids = await foodIds(a, "Œuf bien cuit", "Patate douce", "Épinards");
    await meals.composeMeal(a.ctx, { day: "2026-12-16", slot: "lunch", foodIds: ids, childIds: [tom.id] });
    const [entry] = await meals.listMealPlan(a.ctx, "2026-12-14");
    expect(entry).toMatchObject({ label: "Épinards + patate douce + œuf bien cuit", slot: "lunch" });
    expect(entry!.children.map((c) => c.name)).toEqual(["Tom"]);
    const [meal] = await meals.listComposedMeals(a.ctx, "2026-12-14", "2026-12-20");
    expect([...meal!.foodIds].sort()).toEqual([...ids].sort());

    const [list] = await shopping.listLists(a.ctx);
    const period = { fromDay: "2026-12-14", toDay: "2026-12-20" };
    expect((await shopping.generateFromMealPlan(a.ctx, list!.id, period)).added).toBe(3);
    const items = (await shopping.getList(a.ctx, list!.id)).items;
    expect(items.map((i) => i.name).sort()).toEqual(["Œuf", "Patate douce", "Épinards"].sort());
    expect((await shopping.generateFromMealPlan(a.ctx, list!.id, period)).added).toBe(0);
  });

  it("modifie un repas prévu : aliments, puis texte libre, sans créer de doublon", async () => {
    const tom = await newChild(a, "Tom");
    const day = "2026-12-16";
    const first = await foodIds(a, "Panais", "Poulet");
    const { id } = await meals.composeMeal(a.ctx, { day, slot: "lunch", foodIds: first, childIds: [tom.id] });
    const second = await foodIds(a, "Carotte", "Poulet");
    await meals.composeMeal(a.ctx, { day, slot: "dinner", foodIds: second, notes: "Bien cuit", forAdults: true }, id);
    expect(await meals.listMealPlan(a.ctx, "2026-12-14")).toMatchObject([
      { id, slot: "dinner", label: "Carotte + poulet", notes: "Bien cuit", children: [] },
    ]);
    const [composed] = await meals.listComposedMeals(a.ctx, day, day);
    expect(composed).toMatchObject({ entryId: id });
    expect([...composed!.foodIds].sort()).toEqual([...second].sort());

    await meals.planMeal(a.ctx, { day, slot: "dinner", label: "Restes", childIds: [tom.id] }, id);
    const plan = await meals.listMealPlan(a.ctx, "2026-12-14");
    expect(plan).toMatchObject([{ id, label: "Restes", notes: null, children: [{ name: "Tom" }] }]);
    expect(await meals.listComposedMeals(a.ctx, day, day)).toEqual([]);
  });

  it("ne modifie pas le repas d'un autre foyer", async () => {
    const meal = { day: "2026-12-16", slot: "lunch" as const, forAdults: true };
    const { id } = await meals.planMeal(b.ctx, { ...meal, label: "Chez B" });
    await expect(meals.planMeal(a.ctx, { ...meal, label: "Pris" }, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    const ids = await foodIds(a, "Panais");
    await expect(meals.composeMeal(a.ctx, { ...meal, foodIds: ids }, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await meals.listMealPlan(b.ctx, "2026-12-14")).toMatchObject([{ label: "Chez B" }]);
  });

  it("refuse trop d'aliments d'une même famille, et les aliments d'un autre foyer", async () => {
    const base = { day: "2026-12-16", slot: "lunch" as const, forAdults: true };
    await expect(meals.composeMeal(a.ctx, { ...base, foodIds: [] })).rejects.toThrow();
    const tooMany = await foodIds(a, "Panais", "Carotte", "Navet");
    await expect(meals.composeMeal(a.ctx, { ...base, foodIds: tooMany })).rejects.toMatchObject({ code: "VALIDATION" });
    const foreign = await foodIds(b, "Panais", "Poulet");
    await expect(meals.composeMeal(a.ctx, { ...base, foodIds: foreign })).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(meals.setFoodHidden(a.ctx, foreign[0]!, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("ajoute et masque un aliment ; refuse un doublon", async () => {
    await meals.listFoods(a.ctx);
    const peas = await meals.addFood(a.ctx, { name: "petits pois", group: "vegetable" });
    expect(peas).toMatchObject({ name: "Petits pois", category: "fruits_legumes", isHidden: false });
    await expect(meals.addFood(a.ctx, { name: "PETITS POIS", group: "starch" })).rejects.toMatchObject({ code: "VALIDATION" });
    await meals.setFoodHidden(a.ctx, peas.id, true);
    expect((await meals.listFoods(a.ctx)).find((f) => f.id === peas.id)?.isHidden).toBe(true);
  });
});
