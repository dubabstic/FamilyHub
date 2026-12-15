import "server-only";
import { idSchema } from "@/lib/validation";
import * as mealsRepo from "@/modules/meals/repository";
import type { HouseholdContext } from "@/server/context-types";
import { withHousehold } from "@/server/db/tenant";
import { notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as repo from "./repository";
import { generateSchema, itemSchema, listNameSchema, type ItemInput } from "./validation";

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

export async function addItem(ctx: HouseholdContext, listId: string, input: ItemInput) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(listId);
  const data = itemSchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    if (!(await repo.findList(tx, ctx.householdId, id))) throw notFound("Liste introuvable.");
    const [item] = await repo.insertItems(tx, ctx.householdId, id, [data]);
    return item!;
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

    const merged = new Map<string, repo.ItemValues>();
    for (const ingredient of [...ingredients, ...foods]) {
      const key = `${normalize(ingredient.name)}|${normalize(ingredient.unit)}`;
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

    const current = await repo.listItems(tx, ctx.householdId, id);
    const alreadyThere = new Set(
      current.filter((i) => !i.checkedAt).map((i) => `${normalize(i.name)}|${normalize(i.unit)}`),
    );
    const toAdd = [...merged.entries()].filter(([key]) => !alreadyThere.has(key)).map(([, item]) => item);
    await repo.insertItems(tx, ctx.householdId, id, toAdd);
    return { added: toAdd.length, skipped: merged.size - toAdd.length, meals: entries.length };
  });
}
