import "server-only";
import { addDaysTo } from "@/lib/dates";
import { idSchema, isoDay } from "@/lib/validation";
import type { HouseholdContext } from "@/server/context-types";
import { assertChildrenInHousehold } from "@/server/db/references";
import { withHousehold } from "@/server/db/tenant";
import { AppError, notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as repo from "./repository";
import {
  ingredientSchema,
  mealEntrySchema,
  recipeSchema,
  type IngredientInput,
  type MealEntryInput,
  type RecipeInput,
} from "./validation";

/* ---------- Recettes ---------- */

/** Recettes du foyer, favoris en premier. */
export async function listRecipes(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, (tx) => repo.listRecipes(tx, ctx.householdId));
}

export async function getRecipe(ctx: HouseholdContext, recipeId: string) {
  assertCan(ctx.role, "content.read");
  const id = idSchema.safeParse(recipeId);
  if (!id.success) throw notFound("Recette introuvable.");
  return withHousehold(ctx, async (tx) => {
    const found = await repo.findRecipe(tx, ctx.householdId, id.data);
    if (!found) throw notFound("Recette introuvable.");
    return { ...found, ingredients: await repo.listIngredients(tx, ctx.householdId, [found.id]) };
  });
}

export async function createRecipe(ctx: HouseholdContext, input: RecipeInput) {
  assertCan(ctx.role, "content.write");
  const data = recipeSchema.parse(input);
  return withHousehold(ctx, (tx) => repo.insertRecipe(tx, ctx.householdId, data));
}

export async function updateRecipe(ctx: HouseholdContext, recipeId: string, input: RecipeInput) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(recipeId);
  const data = recipeSchema.parse(input);
  const done = await withHousehold(ctx, (tx) => repo.updateRecipe(tx, ctx.householdId, id, data));
  if (!done) throw notFound("Recette introuvable.");
}

export async function setFavorite(ctx: HouseholdContext, recipeId: string, isFavorite: boolean) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(recipeId);
  const done = await withHousehold(ctx, (tx) => repo.updateRecipe(tx, ctx.householdId, id, { isFavorite }));
  if (!done) throw notFound("Recette introuvable.");
}

/** Supprime la recette ; les repas déjà planifiés gardent leur nom. */
export async function deleteRecipe(ctx: HouseholdContext, recipeId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(recipeId);
  const done = await withHousehold(ctx, (tx) => repo.deleteRecipe(tx, ctx.householdId, id));
  if (!done) throw notFound("Recette introuvable.");
}

export async function addIngredient(ctx: HouseholdContext, recipeId: string, input: IngredientInput) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(recipeId);
  const data = ingredientSchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    if (!(await repo.findRecipe(tx, ctx.householdId, id))) throw notFound("Recette introuvable.");
    return repo.insertIngredient(tx, { householdId: ctx.householdId, recipeId: id, ...data });
  });
}

export async function deleteIngredient(ctx: HouseholdContext, ingredientId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(ingredientId);
  const recipeId = await withHousehold(ctx, (tx) => repo.deleteIngredient(tx, ctx.householdId, id));
  if (!recipeId) throw notFound("Ingrédient introuvable.");
  return recipeId;
}

/* ---------- Planning ---------- */

export async function listMealPlan(ctx: HouseholdContext, fromDay: string, days = 7) {
  assertCan(ctx.role, "content.read");
  const from = isoDay.parse(fromDay);
  return withHousehold(ctx, (tx) => repo.listMealEntries(tx, ctx.householdId, from, addDaysTo(from, days - 1)));
}

export async function planMeal(ctx: HouseholdContext, input: MealEntryInput) {
  assertCan(ctx.role, "content.write");
  const data = mealEntrySchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    let label = data.label;
    if (data.recipeId) {
      const found = await repo.findRecipe(tx, ctx.householdId, data.recipeId);
      if (!found) throw new AppError("VALIDATION", "Recette introuvable.");
      label = found.name; // le nom est conservé même si la recette est supprimée plus tard
    }
    await assertChildrenInHousehold(tx, ctx.householdId, data.childIds);
    return repo.insertMealEntry(
      tx,
      ctx.householdId,
      { day: data.day, slot: data.slot, recipeId: data.recipeId, label: label!, notes: data.notes },
      data.childIds,
    );
  });
}

export async function deleteMealEntry(ctx: HouseholdContext, entryId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(entryId);
  const done = await withHousehold(ctx, (tx) => repo.deleteMealEntry(tx, ctx.householdId, id));
  if (!done) throw notFound("Repas introuvable.");
}
