/**
 * Vérifie, action par action, que les droits du tableau src/server/permissions.ts
 * sont bien appliqués par les services (et pas seulement masqués dans l'interface).
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as calendar from "@/modules/calendar/service";
import * as childcare from "@/modules/childcare/service";
import * as children from "@/modules/children/service";
import * as households from "@/modules/households/service";
import * as meals from "@/modules/meals/service";
import * as shopping from "@/modules/shopping/service";
import * as tasks from "@/modules/tasks/service";
import type { HouseholdContext } from "@/server/context-types";
import { closeDb } from "@/server/db/client";
import { adminPool, resetDatabase } from "../support/db";
import { addParent, createFamily } from "../support/families";

beforeEach(resetDatabase);
afterAll(async () => {
  await closeDb();
  await adminPool.end();
});

const FAKE_ID = "00000000-0000-4000-8000-000000000000";
const forbidden = { code: "FORBIDDEN" };

describe("un parent (non propriétaire)", () => {
  it("ne peut ni inviter, ni retirer, ni renommer le foyer, ni voir les liens d'invitation", async () => {
    const family = await createFamily("Alice");
    const bob = await addParent(family, "Bob");
    await expect(households.createInvitation(bob.ctx, { email: "x@exemple.fr" })).rejects.toMatchObject(forbidden);
    await expect(households.removeMember(bob.ctx, family.ctx.memberId)).rejects.toMatchObject(forbidden);
    await expect(households.renameHousehold(bob.ctx, { name: "Pirate" })).rejects.toMatchObject(forbidden);
    await expect(households.revokeInvitation(bob.ctx, FAKE_ID)).rejects.toMatchObject(forbidden);
    await expect(households.listOpenInvitations(bob.ctx)).rejects.toMatchObject(forbidden);
    // …mais il voit bien les membres.
    expect(await households.listMembers(bob.ctx)).toHaveLength(2);
  });
});

describe("un rôle en lecture seule (futur « caregiver »)", () => {
  it("peut lire mais aucune écriture ne passe, dans aucun module", async () => {
    const family = await createFamily("Alice");
    const ro: HouseholdContext = { ...family.ctx, role: "caregiver" };

    // Lecture autorisée.
    await expect(children.listChildren(ro)).resolves.toBeDefined();
    await expect(tasks.listOpenTasks(ro)).resolves.toBeDefined();
    await expect(shopping.listLists(ro)).resolves.toBeDefined();
    await expect(meals.listRecipes(ro)).resolves.toBeDefined();

    const writes: Array<[string, () => Promise<unknown>]> = [
      ["children.createChild", () => children.createChild(ro, { firstName: "X", birthDate: "2024-01-01" } as never)],
      ["children.updateChild", () => children.updateChild(ro, FAKE_ID, { firstName: "X" } as never)],
      ["children.deleteChild", () => children.deleteChild(ro, FAKE_ID)],
      ["children.addEntry", () => children.addEntry(ro, FAKE_ID, { kind: "note", title: "X" } as never)],
      ["children.deleteEntry", () => children.deleteEntry(ro, FAKE_ID)],
      ["calendar.createEvent", () => calendar.createEvent(ro, {} as never)],
      ["calendar.updateEvent", () => calendar.updateEvent(ro, FAKE_ID, {} as never)],
      ["calendar.deleteEvent", () => calendar.deleteEvent(ro, FAKE_ID)],
      ["meals.createRecipe", () => meals.createRecipe(ro, {} as never)],
      ["meals.updateRecipe", () => meals.updateRecipe(ro, FAKE_ID, {} as never)],
      ["meals.setFavorite", () => meals.setFavorite(ro, FAKE_ID, true)],
      ["meals.deleteRecipe", () => meals.deleteRecipe(ro, FAKE_ID)],
      ["meals.addIngredient", () => meals.addIngredient(ro, FAKE_ID, {} as never)],
      ["meals.deleteIngredient", () => meals.deleteIngredient(ro, FAKE_ID)],
      ["meals.planMeal", () => meals.planMeal(ro, {} as never)],
      ["meals.deleteMealEntry", () => meals.deleteMealEntry(ro, FAKE_ID)],
      ["meals.composeMeal", () => meals.composeMeal(ro, {} as never)],
      ["meals.addFood", () => meals.addFood(ro, {} as never)],
      ["meals.setFoodHidden", () => meals.setFoodHidden(ro, FAKE_ID, true)],
      ["childcare.setRun", () => childcare.setRun(ro, {} as never)],
      ["childcare.copyPreviousWeek", () => childcare.copyPreviousWeek(ro, {} as never)],
      ["shopping.createList", () => shopping.createList(ro, { name: "X" })],
      ["shopping.deleteList", () => shopping.deleteList(ro, FAKE_ID)],
      ["shopping.addItem", () => shopping.addItem(ro, FAKE_ID, {} as never)],
      ["shopping.updateItem", () => shopping.updateItem(ro, FAKE_ID, {} as never)],
      ["shopping.setChecked", () => shopping.setChecked(ro, FAKE_ID, true)],
      ["shopping.deleteItem", () => shopping.deleteItem(ro, FAKE_ID)],
      ["shopping.clearChecked", () => shopping.clearChecked(ro, FAKE_ID)],
      ["shopping.generateFromMealPlan", () => (shopping.generateFromMealPlan as (...a: unknown[]) => Promise<unknown>)(ro, FAKE_ID, {})],
      ["tasks.createTask", () => tasks.createTask(ro, {} as never)],
      ["tasks.updateTask", () => tasks.updateTask(ro, FAKE_ID, {} as never)],
      ["tasks.setTaskStatus", () => tasks.setTaskStatus(ro, FAKE_ID, "done")],
      ["tasks.deleteTask", () => tasks.deleteTask(ro, FAKE_ID)],
    ];
    for (const [name, run] of writes) {
      await expect(run(), name).rejects.toMatchObject(forbidden);
    }
  });
});
