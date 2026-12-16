import "server-only";
import { idSchema } from "@/lib/validation";
import * as mealsRepo from "@/modules/meals/repository";
import type { HouseholdContext } from "@/server/context-types";
import { withHousehold } from "@/server/db/tenant";
import { notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as repo from "./repository";
import type { ShoppingCategory } from "./categories";
import { guessCategory, itemKey, parseItemText } from "./parse";
import { scaleIngredients } from "@/modules/batch/portions";
import { z } from "zod";
import type { Tx } from "@/server/db/tenant";
import {
  generateSchema,
  itemEditSchema,
  itemSchema,
  itemTextSchema,
  listNameSchema,
  type ItemEditInput,
} from "./validation";

/** Listes du foyer ; une liste « Courses » est créée automatiquement s'il n'y en a aucune. */
export async function listLists(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, async (tx) => {
    const lists = await repo.listLists(tx, ctx.householdId);
    if (lists.length > 0 || ctx.role === "caregiver") return lists;
    return [await repo.insertList(tx, ctx.householdId, "Courses")];
  });
}

export async function getList(ctx: HouseholdContext, listId: string) {
  assertCan(ctx.role, "content.read");
  const id = idSchema.safeParse(listId);
  if (!id.success) throw notFound("Liste introuvable.");
  return withHousehold(ctx, async (tx) => {
    const list = await repo.findList(tx, ctx.householdId, id.data);
    if (!list) throw notFound("Liste introuvable.");
    return { ...list, items: await repo.listItems(tx, ctx.householdId, list.id) };
  });
}

export async function createList(ctx: HouseholdContext, input: { name: string }) {
  assertCan(ctx.role, "content.write");
  const { name } = listNameSchema.parse(input);
  return withHousehold(ctx, (tx) => repo.insertList(tx, ctx.householdId, name));
}

export async function deleteList(ctx: HouseholdContext, listId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(listId);
  const done = await withHousehold(ctx, (tx) => repo.deleteList(tx, ctx.householdId, id));
  if (!done) throw notFound("Liste introuvable.");
}

/** Mots propres au foyer : ses aliments, puis ses corrections de rayon (prioritaires). */
async function householdWords(tx: Tx, householdId: string) {
  const words = new Map<string, ShoppingCategory>();
  for (const food of await mealsRepo.listFoods(tx, householdId)) {
    words.set(itemKey(food.name.replace(/ bien cuit$/i, "")), food.category as ShoppingCategory);
  }
  for (const memory of await repo.listCategoryMemory(tx, householdId)) {
    words.set(memory.itemKey, memory.category as ShoppingCategory);
  }
  return words;
}

/** Ajoute un article tapé en une case (« 2 oignons ») : quantité lue, rayon deviné. */
export async function addItem(ctx: HouseholdContext, listId: string, input: { text: string }) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(listId);
  const { text } = itemTextSchema.parse(input);
  const parsed = parseItemText(text);
  return withHousehold(ctx, async (tx) => {
    if (!(await repo.findList(tx, ctx.householdId, id))) throw notFound("Liste introuvable.");
    const category = guessCategory(parsed.name, await householdWords(tx, ctx.householdId));
    const data = itemSchema.parse({ ...parsed, category });
    const [item] = await repo.insertItems(tx, ctx.householdId, id, [data]);
    return item!;
  });
}

/**
 * Modifie un article (texte et rayon). Si le rayon a été changé à la main,
 * le foyer s'en souvient pour les prochains articles du même nom.
 */
export async function updateItem(ctx: HouseholdContext, itemId: string, input: ItemEditInput) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(itemId);
  const { text, category } = itemEditSchema.parse(input);
  const data = itemSchema.parse({ ...parseItemText(text), category });
  return withHousehold(ctx, async (tx) => {
    const item = await repo.findItem(tx, ctx.householdId, id);
    if (!item) throw notFound("Article introuvable (peut-être supprimé par l'autre parent).");
    if (category !== item.category) await repo.rememberCategory(tx, ctx.householdId, itemKey(data.name), category);
    await repo.updateItem(tx, ctx.householdId, id, data);
    return item.listId;
  });
}

export async function setChecked(ctx: HouseholdContext, itemId: string, checked: boolean) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(itemId);
  const listId = await withHousehold(ctx, (tx) => repo.setChecked(tx, ctx.householdId, id, ctx.memberId, checked));
  if (!listId) throw notFound("Article introuvable (peut-être supprimé par l'autre parent).");
  return listId;
}

export async function deleteItem(ctx: HouseholdContext, itemId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(itemId);
  const listId = await withHousehold(ctx, (tx) => repo.deleteItem(tx, ctx.householdId, id));
  if (!listId) throw notFound("Article introuvable (peut-être déjà supprimé).");
  return listId;
}

export async function clearChecked(ctx: HouseholdContext, listId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(listId);
  return withHousehold(ctx, (tx) => repo.deleteCheckedItems(tx, ctx.householdId, id));
}

const normalize = (text: string | null) => (text ?? "").trim().toLowerCase();
const portionCountSchema = z.number().int("Nombre de portions entier attendu.").min(1).max(100);

type IngredientLine = { name: string; quantity: number | null; unit: string | null; category: string };

/**
 * Ajoute des ingrédients à une liste : les identiques (même nom, même unité) sont additionnés,
 * et un article déjà présent et non coché n'est pas ajouté une seconde fois.
 */
async function mergeIntoList(tx: Tx, householdId: string, listId: string, lines: readonly IngredientLine[]) {
  const merged = new Map<string, repo.ItemValues>();
  for (const ingredient of lines) {
    const key = `${itemKey(ingredient.name)}|${normalize(ingredient.unit)}`;
    const existing = merged.get(key);
    if (existing) {
      existing.quantity =
        existing.quantity !== null && ingredient.quantity !== null
          ? Math.round((existing.quantity + ingredient.quantity) * 100) / 100
          : null;
    } else {
      merged.set(key, {
        name: ingredient.name,
        quantity: ingredient.quantity,
        unit: ingredient.unit,
        category: ingredient.category,
        fromMealPlan: true,
      });
    }
  }
  const current = await repo.listItems(tx, householdId, listId);
  const alreadyThere = new Set(
    current.filter((i) => !i.checkedAt).map((i) => `${itemKey(i.name)}|${normalize(i.unit)}`),
  );
  const toAdd = [...merged.entries()].filter(([key]) => !alreadyThere.has(key)).map(([, item]) => item);
  await repo.insertItems(tx, householdId, listId, toAdd);
  return { added: toAdd.length, skipped: merged.size - toAdd.length };
}

/**
 * Ajoute à la liste les ingrédients d'une recette pour `portions` portions (calculateur, batch cooking).
 * Les quantités sont multipliées par portions ÷ portions de la recette.
 */
export async function addRecipeToList(ctx: HouseholdContext, listId: string, recipeId: string, portions: number) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(listId);
  const rid = idSchema.parse(recipeId);
  const count = portionCountSchema.parse(portions);
  return withHousehold(ctx, async (tx) => addRecipeToListTx(tx, ctx.householdId, id, rid, count));
}

/** Même chose, dans une transaction déjà ouverte (nouvelle session de batch cooking). */
export async function addRecipeToListTx(tx: Tx, householdId: string, listId: string, recipeId: string, portions: number) {
  if (!(await repo.findList(tx, householdId, listId))) throw notFound("Liste introuvable.");
  const recipe = await mealsRepo.findRecipe(tx, householdId, recipeId);
  if (!recipe) throw notFound("Recette introuvable.");
  const ingredients = scaleIngredients(await mealsRepo.listIngredients(tx, householdId, [recipeId]), recipe.servings, portions);
  return mergeIntoList(tx, householdId, listId, ingredients);
}

/**
 * Ajoute à la liste les ingrédients des repas planifiés sur la période (recettes et repas composés).
 * Les ingrédients identiques (même nom, même unité) sont additionnés.
 * Un article déjà présent et non coché dans la liste n'est pas ajouté une seconde fois.
 */
export async function generateFromMealPlan(
  ctx: HouseholdContext,
  listId: string,
  input: { fromDay: string; toDay: string },
) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(listId);
  const { fromDay, toDay } = generateSchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    if (!(await repo.findList(tx, ctx.householdId, id))) throw notFound("Liste introuvable.");
    const entries = await mealsRepo.listMealEntries(tx, ctx.householdId, fromDay, toDay);
    const recipeIds = entries.flatMap((e) => (e.recipeId ? [e.recipeId] : []));
    // Une recette planifiée deux fois compte deux fois.
    const ingredients = (await mealsRepo.listIngredients(tx, ctx.householdId, [...new Set(recipeIds)])).flatMap(
      (ingredient) => recipeIds.filter((r) => r === ingredient.recipeId).map(() => ingredient),
    );

    // Repas composés : un aliment par article, sans quantité.
    const foods = (await mealsRepo.listMealFoods(tx, ctx.householdId, fromDay, toDay)).map((food) => ({
      name: food.name.replace(/ bien cuit$/i, ""), // « bien cuit » concerne la cuisson, pas les courses
      quantity: null,
      unit: null,
      category: food.category,
    }));

    const { added, skipped } = await mergeIntoList(tx, ctx.householdId, id, [...ingredients, ...foods]);
    return { added, skipped, meals: entries.length };
  });
}
