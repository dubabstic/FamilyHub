"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field, fieldList } from "@/lib/validation";
import * as shopping from "@/modules/shopping/service";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import * as service from "./service";
import type { ServeInput } from "./validation";

type FormState<T = undefined> = ActionResult<T> | null;

const refresh = () => {
  revalidatePath("/repas", "layout");
  revalidatePath("/accueil");
};

export async function createSessionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.createSession(await getHouseholdContext(), {
      recipeId: field(formData, "recipeId"),
      label: field(formData, "label"),
      moment: field(formData, "moment") as "meal" | "snack",
      fridgePortions: field(formData, "fridgePortions") || "0",
      freezerPortions: field(formData, "freezerPortions") || "0",
      preparedOn: field(formData, "preparedOn"),
      portionSize: field(formData, "portionSize"),
      portionUnit: field(formData, "portionUnit"),
      notes: field(formData, "notes"),
      childIds: fieldList(formData, "childIds"),
      shoppingListId: formData.get("toShopping") === "on" ? field(formData, "shoppingListId") : "",
    });
    return undefined;
  });
  if (!result.ok) return result;
  refresh();
  revalidatePath("/courses", "layout");
  redirect("/repas/batch");
}

/** Sert une portion ; la case « Ajouter au planning » envoie aussi le jour et le moment. */
export async function servePortionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const plan: ServeInput["plan"] =
      formData.get("addToPlan") === "on"
        ? { day: field(formData, "day"), slot: field(formData, "slot") as "breakfast" | "lunch" | "snack" | "dinner" }
        : null;
    await service.servePortion(await getHouseholdContext(), field(formData, "id"), { plan });
    return undefined;
  });
  if (result.ok) refresh();
  return result;
}

export async function givePortionBackAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.givePortionBack(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (result.ok) refresh();
  return result;
}

/** « id » contient le lot et le rangement visé : « lot:freezer ». */
export async function moveLotAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const [id, storage] = field(formData, "id").split(":");
    await service.moveLot(await getHouseholdContext(), id ?? "", storage ?? "");
    return undefined;
  });
  if (result.ok) refresh();
  return result;
}

export async function deleteLotAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.deleteLot(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (result.ok) refresh();
  return result;
}

export async function clearFinishedLotsAction(): Promise<FormState> {
  const result = await runAction(async () => {
    await service.clearFinishedLots(await getHouseholdContext());
    return undefined;
  });
  if (result.ok) refresh();
  return result;
}

/** Calculateur d'une recette : ajoute ses ingrédients pour N portions à la liste choisie. */
export async function addRecipeToShoppingAction(
  _prev: FormState<{ added: number; skipped: number }>,
  formData: FormData,
): Promise<FormState<{ added: number; skipped: number }>> {
  const listId = field(formData, "listId");
  const result = await runAction(async () =>
    shopping.addRecipeToList(
      await getHouseholdContext(),
      listId,
      field(formData, "recipeId"),
      Number(field(formData, "portions")),
    ),
  );
  if (result.ok) revalidatePath(`/courses/${listId}`);
  return result;
}
