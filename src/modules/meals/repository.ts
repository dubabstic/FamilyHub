import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { child } from "@/modules/children/schema";
import type { Tx } from "@/server/db/tenant";
import type { FoodGroup } from "./foods";
import { food, mealPlanEntry, mealPlanEntryChild, mealPlanEntryFood, recipe, recipeIngredient, type MealSlot } from "./schema";

export function listRecipes(tx: Tx, householdId: string) {
  return tx
    .select()
    .from(recipe)
    .where(eq(recipe.householdId, householdId))
    .orderBy(desc(recipe.isFavorite), asc(recipe.name));
}

export async function findRecipe(tx: Tx, householdId: string, id: string) {
  const [row] = await tx.select().from(recipe).where(and(eq(recipe.householdId, householdId), eq(recipe.id, id)));
  return row;
}

type RecipeValues = {
  name: string;
  instructions: string | null;
  prepMinutes: number | null;
  servings: number | null;
  isFavorite: boolean;
  forBaby: boolean;
  moment: "meal" | "snack";
  portionSize: number | null;
  portionUnit: string | null;
};

export async function insertRecipe(tx: Tx, householdId: string, values: RecipeValues) {
  const [row] = await tx.insert(recipe).values({ householdId, ...values }).returning();
  return row!;
}

export async function updateRecipe(tx: Tx, householdId: string, id: string, values: Partial<RecipeValues>) {
  const rows = await tx
    .update(recipe)
    .set(values)
    .where(and(eq(recipe.householdId, householdId), eq(recipe.id, id)))
    .returning({ id: recipe.id });
  return rows.length > 0;
}

export async function deleteRecipe(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(recipe)
    .where(and(eq(recipe.householdId, householdId), eq(recipe.id, id)))
    .returning({ id: recipe.id });
  return rows.length > 0;
}

export function listIngredients(tx: Tx, householdId: string, recipeIds: string[]) {
  if (recipeIds.length === 0) return Promise.resolve([]);
  return tx
    .select()
    .from(recipeIngredient)
    .where(and(eq(recipeIngredient.householdId, householdId), inArray(recipeIngredient.recipeId, recipeIds)))
    .orderBy(asc(recipeIngredient.createdAt));
}

export async function insertIngredient(
  tx: Tx,
  values: {
    householdId: string;
    recipeId: string;
    name: string;
    quantity: number | null;
    unit: string | null;
    category: string;
  },
) {
  const [row] = await tx.insert(recipeIngredient).values(values).returning();
  return row!;
}

export async function deleteIngredient(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(recipeIngredient)
    .where(and(eq(recipeIngredient.householdId, householdId), eq(recipeIngredient.id, id)))
    .returning({ recipeId: recipeIngredient.recipeId });
  return rows[0]?.recipeId;
}

export async function listMealEntries(tx: Tx, householdId: string, fromDay: string, toDay: string) {
  const entries = await tx
    .select()
    .from(mealPlanEntry)
    .where(and(eq(mealPlanEntry.householdId, householdId), gte(mealPlanEntry.day, fromDay), lte(mealPlanEntry.day, toDay)))
    .orderBy(asc(mealPlanEntry.day), asc(mealPlanEntry.createdAt));
  if (entries.length === 0) return [];
  const links = await tx
    .select({ entryId: mealPlanEntryChild.entryId, id: child.id, name: child.firstName })
    .from(mealPlanEntryChild)
    .innerJoin(child, eq(child.id, mealPlanEntryChild.childId))
    .where(
      and(
        eq(mealPlanEntryChild.householdId, householdId),
        inArray(
          mealPlanEntryChild.entryId,
          entries.map((e) => e.id),
        ),
      ),
    );
  return entries.map((e) => ({
    ...e,
    children: links.filter((l) => l.entryId === e.id).map(({ id, name }) => ({ id, name })),
  }));
}

type MealEntryValues = {
  day: string;
  slot: MealSlot;
  recipeId: string | null;
  label: string;
  notes: string | null;
  forAdults: boolean;
};

async function insertMealEntryLinks(
  tx: Tx,
  householdId: string,
  entryId: string,
  childIds: readonly string[],
  foodIds: readonly string[],
) {
  if (childIds.length > 0) {
    await tx
      .insert(mealPlanEntryChild)
      .values([...new Set(childIds)].map((childId) => ({ householdId, entryId, childId })));
  }
  if (foodIds.length > 0) {
    await tx.insert(mealPlanEntryFood).values(foodIds.map((foodId) => ({ householdId, entryId, foodId })));
  }
}

export async function insertMealEntry(
  tx: Tx,
  householdId: string,
  values: MealEntryValues,
  childIds: readonly string[],
  foodIds: readonly string[],
) {
  const [row] = await tx.insert(mealPlanEntry).values({ householdId, ...values }).returning();
  await insertMealEntryLinks(tx, householdId, row!.id, childIds, foodIds);
  return row!;
}

/** Remplace le contenu d'un repas prévu, y compris ses enfants et ses aliments. */
export async function replaceMealEntry(
  tx: Tx,
  householdId: string,
  id: string,
  values: MealEntryValues,
  childIds: readonly string[],
  foodIds: readonly string[],
) {
  const [row] = await tx
    .update(mealPlanEntry)
    .set(values)
    .where(and(eq(mealPlanEntry.householdId, householdId), eq(mealPlanEntry.id, id)))
    .returning();
  if (!row) return null;
  await tx
    .delete(mealPlanEntryChild)
    .where(and(eq(mealPlanEntryChild.householdId, householdId), eq(mealPlanEntryChild.entryId, id)));
  await tx
    .delete(mealPlanEntryFood)
    .where(and(eq(mealPlanEntryFood.householdId, householdId), eq(mealPlanEntryFood.entryId, id)));
  await insertMealEntryLinks(tx, householdId, id, childIds, foodIds);
  return row;
}

export async function deleteMealEntry(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(mealPlanEntry)
    .where(and(eq(mealPlanEntry.householdId, householdId), eq(mealPlanEntry.id, id)))
    .returning({ id: mealPlanEntry.id });
  return rows.length > 0;
}

/* ---------- Aliments ---------- */

export function listFoods(tx: Tx, householdId: string) {
  return tx.select().from(food).where(eq(food.householdId, householdId)).orderBy(asc(food.name));
}

type FoodValues = { name: string; group: FoodGroup; category: string };

/** Ajoute des aliments ; ceux qui existent déjà (même nom) sont ignorés. */
export function insertFoods(tx: Tx, householdId: string, foods: FoodValues[]) {
  return tx
    .insert(food)
    .values(foods.map((f) => ({ householdId, ...f })))
    .onConflictDoNothing()
    .returning();
}

export async function setFoodHidden(tx: Tx, householdId: string, id: string, isHidden: boolean) {
  const rows = await tx
    .update(food)
    .set({ isHidden })
    .where(and(eq(food.householdId, householdId), eq(food.id, id)))
    .returning({ id: food.id });
  return rows.length > 0;
}

/** Aliments des repas composés sur la période (bornes incluses). */
export function listMealFoods(tx: Tx, householdId: string, fromDay: string, toDay: string) {
  return tx
    .select({
      entryId: mealPlanEntry.id,
      day: mealPlanEntry.day,
      forAdults: mealPlanEntry.forAdults,
      forBaby: sql<boolean>`exists (select 1 from ${mealPlanEntryChild} where ${mealPlanEntryChild.entryId} = ${mealPlanEntry.id})`,
      foodId: food.id,
      name: food.name,
      category: food.category,
    })
    .from(mealPlanEntryFood)
    .innerJoin(mealPlanEntry, eq(mealPlanEntry.id, mealPlanEntryFood.entryId))
    .innerJoin(food, eq(food.id, mealPlanEntryFood.foodId))
    .where(
      and(eq(mealPlanEntryFood.householdId, householdId), gte(mealPlanEntry.day, fromDay), lte(mealPlanEntry.day, toDay)),
    )
    .orderBy(asc(mealPlanEntry.day), asc(mealPlanEntry.createdAt), asc(food.name));
}
