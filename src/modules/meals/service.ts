import "server-only";
import { addDaysTo } from "@/lib/dates";
import { idSchema, isoDay } from "@/lib/validation";
import type { HouseholdContext } from "@/server/context-types";
import { assertChildrenInHousehold } from "@/server/db/references";
import { type Tx, withHousehold } from "@/server/db/tenant";
import { AppError, notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import { DEFAULT_FOODS, FOOD_GROUPS, GROUP_CATEGORY, GROUP_LIMITS, mealLabel } from "./foods";
import * as repo from "./repository";
import {
  composedMealSchema,
  foodSchema,
  ingredientSchema,
  mealEntrySchema,
  recipeSchema,
  type ComposedMealInput,
  type FoodInput,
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

/** Ajoute un repas, ou remplace celui dont l'identifiant est donné. */
async function saveMealEntry(
  tx: Tx,
  ctx: HouseholdContext,
  entryId: string | null,
  values: Parameters<typeof repo.insertMealEntry>[2],
  childIds: readonly string[],
  foodIds: readonly string[] = [],
) {
  await assertChildrenInHousehold(tx, ctx.householdId, childIds);
  if (!entryId) return repo.insertMealEntry(tx, ctx.householdId, values, childIds, foodIds);
  const saved = await repo.replaceMealEntry(tx, ctx.householdId, entryId, values, childIds, foodIds);
  if (!saved) throw notFound("Repas introuvable.");
  return saved;
}

/** Prévoit une recette ou un repas en texte libre ; `entryId` pour modifier un repas déjà prévu. */
export async function planMeal(ctx: HouseholdContext, input: MealEntryInput, entryId?: string) {
  assertCan(ctx.role, "content.write");
  const id = entryId ? idSchema.parse(entryId) : null;
  const data = mealEntrySchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    let label = data.label;
    if (data.recipeId) {
      const found = await repo.findRecipe(tx, ctx.householdId, data.recipeId);
      if (!found) throw new AppError("VALIDATION", "Recette introuvable.");
      label = found.name; // le nom est conservé même si la recette est supprimée plus tard
    }
    const values = {
      day: data.day,
      slot: data.slot,
      recipeId: data.recipeId,
      label: label!,
      notes: data.notes,
      forAdults: data.forAdults,
    };
    return saveMealEntry(tx, ctx, id, values, data.childIds);
  });
}

export async function deleteMealEntry(ctx: HouseholdContext, entryId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(entryId);
  const done = await withHousehold(ctx, (tx) => repo.deleteMealEntry(tx, ctx.householdId, id));
  if (!done) throw notFound("Repas introuvable.");
}

/* ---------- Composer un repas ---------- */

/** Aliments du foyer ; la liste de départ est créée automatiquement s'il n'y en a aucun. */
export async function listFoods(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, async (tx) => {
    const foods = await repo.listFoods(tx, ctx.householdId);
    if (foods.length > 0 || ctx.role === "caregiver") return foods;
    await repo.insertFoods(tx, ctx.householdId, DEFAULT_FOODS);
    return repo.listFoods(tx, ctx.householdId);
  });
}

export async function addFood(ctx: HouseholdContext, input: FoodInput) {
  assertCan(ctx.role, "content.write");
  const data = foodSchema.parse(input);
  const name = data.name.charAt(0).toUpperCase() + data.name.slice(1);
  return withHousehold(ctx, async (tx) => {
    const [created] = await repo.insertFoods(tx, ctx.householdId, [
      { name, group: data.group, category: GROUP_CATEGORY[data.group] },
    ]);
    if (!created) throw new AppError("VALIDATION", "Cet aliment est déjà dans la liste (peut-être masqué).");
    return created;
  });
}

export async function setFoodHidden(ctx: HouseholdContext, foodId: string, isHidden: boolean) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(foodId);
  const done = await withHousehold(ctx, (tx) => repo.setFoodHidden(tx, ctx.householdId, id, isHidden));
  if (!done) throw notFound("Aliment introuvable.");
}

/** Repas composés sur la période : le jour et les aliments de chacun. */
export async function listComposedMeals(ctx: HouseholdContext, fromDay: string, toDay: string) {
  assertCan(ctx.role, "content.read");
  const [from, to] = [isoDay.parse(fromDay), isoDay.parse(toDay)];
  const rows = await withHousehold(ctx, (tx) => repo.listMealFoods(tx, ctx.householdId, from, to));
  type Composed = { entryId: string; day: string; forAdults: boolean; forBaby: boolean; foodIds: string[] };
  const meals = new Map<string, Composed>();
  for (const { entryId, day, forAdults, forBaby, foodId } of rows) {
    const meal = meals.get(entryId) ?? { entryId, day, forAdults, forBaby, foodIds: [] };
    meal.foodIds.push(foodId);
    meals.set(entryId, meal);
  }
  return [...meals.values()];
}

/**
 * Prévoit un repas fait d'aliments choisis ; son nom est écrit automatiquement.
 * `entryId` pour modifier un repas déjà prévu.
 */
export async function composeMeal(ctx: HouseholdContext, input: ComposedMealInput, entryId?: string) {
  assertCan(ctx.role, "content.write");
  const id = entryId ? idSchema.parse(entryId) : null;
  const data = composedMealSchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    const foods = (await repo.listFoods(tx, ctx.householdId)).filter((f) => data.foodIds.includes(f.id));
    if (foods.length !== data.foodIds.length) throw new AppError("VALIDATION", "Un des aliments choisis est introuvable.");
    if (FOOD_GROUPS.some((group) => foods.filter((f) => f.group === group).length > GROUP_LIMITS[group])) {
      throw new AppError("VALIDATION", "Choisissez 2 légumes maximum, et un seul aliment dans les autres familles.");
    }
    const values = {
      day: data.day,
      slot: data.slot,
      recipeId: null,
      label: mealLabel(foods),
      notes: data.notes,
      forAdults: data.forAdults,
    };
    return saveMealEntry(tx, ctx, id, values, data.childIds, data.foodIds);
  });
}

/** Recettes avec leurs ingrédients (calcul des portions dans une session de batch), recettes bébé d'abord. */
export async function listRecipesWithIngredients(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, async (tx) => {
    const recipes = await repo.listRecipes(tx, ctx.householdId);
    const ingredients = await repo.listIngredients(
      tx,
      ctx.householdId,
      recipes.map((r) => r.id),
    );
    return recipes
      .map((r) => ({ ...r, ingredients: ingredients.filter((i) => i.recipeId === r.id) }))
      .sort((a, b) => Number(b.forBaby) - Number(a.forBaby));
  });
}
