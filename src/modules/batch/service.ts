import "server-only";
import { idSchema } from "@/lib/validation";
import * as mealsRepo from "@/modules/meals/repository";
import { addRecipeToListTx } from "@/modules/shopping/service";
import type { HouseholdContext } from "@/server/context-types";
import { assertChildrenInHousehold } from "@/server/db/references";
import { withHousehold } from "@/server/db/tenant";
import { AppError, notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as repo from "./repository";
import { serveSchema, sessionSchema, storageSchema, type ServeInput, type SessionInput } from "./validation";

/** Lots du foyer (les plus anciens d'abord), avec leurs enfants. */
export async function listLots(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, (tx) => repo.listLots(tx, ctx.householdId));
}

/**
 * Enregistre une session de batch : un lot au frigo et/ou un lot au congélateur.
 * Avec une liste de courses, ajoute aussi les ingrédients recalculés pour toutes les portions.
 */
export async function createSession(ctx: HouseholdContext, input: SessionInput) {
  assertCan(ctx.role, "content.write");
  const data = sessionSchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    await assertChildrenInHousehold(tx, ctx.householdId, data.childIds);
    let label = data.label;
    let { portionSize, portionUnit } = data;
    if (data.recipeId) {
      const recipe = await mealsRepo.findRecipe(tx, ctx.householdId, data.recipeId);
      if (!recipe) throw new AppError("VALIDATION", "Recette introuvable.");
      label ??= recipe.name;
      portionSize ??= recipe.portionSize;
      portionUnit ??= recipe.portionUnit;
    }
    const common = {
      recipeId: data.recipeId,
      label: label!,
      moment: data.moment,
      preparedOn: data.preparedOn,
      portionSize,
      portionUnit,
      notes: data.notes,
    };
    const lots = [];
    if (data.fridgePortions > 0) {
      lots.push(await repo.insertLot(tx, ctx.householdId, { ...common, storage: "fridge", portionsMade: data.fridgePortions }, data.childIds));
    }
    if (data.freezerPortions > 0) {
      lots.push(await repo.insertLot(tx, ctx.householdId, { ...common, storage: "freezer", portionsMade: data.freezerPortions }, data.childIds));
    }
    const shopping =
      data.shoppingListId && data.recipeId
        ? await addRecipeToListTx(tx, ctx.householdId, data.shoppingListId, data.recipeId, data.fridgePortions + data.freezerPortions)
        : null;
    return { lots, shopping };
  });
}

/**
 * Sert une portion d'un lot. Avec `plan`, le repas est aussi ajouté au planning,
 * pour les enfants du lot (ligne Bébé) ; un lot sans enfant va dans la ligne Adultes.
 */
export async function servePortion(ctx: HouseholdContext, lotId: string, input: ServeInput = {}) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(lotId);
  const { plan } = serveSchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    const lot = await repo.findLot(tx, ctx.householdId, id);
    if (!lot) throw notFound("Lot introuvable.");
    const taken = await repo.takePortion(tx, ctx.householdId, id);
    if (!taken) throw new AppError("VALIDATION", "Il ne reste plus de portion dans ce lot.");
    if (plan) {
      await mealsRepo.insertMealEntry(
        tx,
        ctx.householdId,
        {
          day: plan.day,
          slot: plan.slot,
          recipeId: lot.recipeId,
          label: lot.label,
          notes: null,
          forAdults: lot.childIds.length === 0,
        },
        lot.childIds,
        [],
      );
    }
    return taken;
  });
}

/** Remet une portion dans le lot (clic par erreur). */
export async function givePortionBack(ctx: HouseholdContext, lotId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(lotId);
  return withHousehold(ctx, async (tx) => {
    const row = await repo.givePortionBack(tx, ctx.householdId, id);
    if (row) return row;
    if (!(await repo.findLot(tx, ctx.householdId, id))) throw notFound("Lot introuvable.");
    throw new AppError("VALIDATION", "Le lot est déjà complet.");
  });
}

export async function moveLot(ctx: HouseholdContext, lotId: string, storage: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(lotId);
  const to = storageSchema.parse(storage);
  const done = await withHousehold(ctx, (tx) => repo.setStorage(tx, ctx.householdId, id, to));
  if (!done) throw notFound("Lot introuvable.");
}

export async function deleteLot(ctx: HouseholdContext, lotId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(lotId);
  const done = await withHousehold(ctx, (tx) => repo.deleteLot(tx, ctx.householdId, id));
  if (!done) throw notFound("Lot introuvable.");
}

/** Vide la liste des lots terminés (0 portion restante). */
export async function clearFinishedLots(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.write");
  return withHousehold(ctx, (tx) => repo.deleteFinishedLots(tx, ctx.householdId));
}
