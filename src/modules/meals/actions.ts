"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field, fieldList } from "@/lib/validation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import * as service from "./service";
import type { IngredientInput, MealEntryInput } from "./validation";

type FormState = ActionResult<undefined> | null;

const recipeInput = (formData: FormData) => ({
  name: field(formData, "name"),
  instructions: field(formData, "instructions"),
  prepMinutes: field(formData, "prepMinutes"),
  servings: field(formData, "servings"),
  isFavorite: formData.get("isFavorite") === "on",
});

export async function createRecipeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let id = "";
  const result = await runAction(async () => {
    id = (await service.createRecipe(await getHouseholdContext(), recipeInput(formData))).id;
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/repas", "layout");
  redirect(`/repas/recettes/${id}`);
}

export async function updateRecipeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.updateRecipe(await getHouseholdContext(), field(formData, "id"), recipeInput(formData));
    return undefined;
  });
  if (result.ok) revalidatePath("/repas", "layout");
  return result;
}

export async function toggleFavoriteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const [id, value] = field(formData, "id").split(":");
    await service.setFavorite(await getHouseholdContext(), id ?? "", value === "1");
    return undefined;
  });
  if (result.ok) revalidatePath("/repas", "layout");
  return result;
}

export async function deleteRecipeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.deleteRecipe(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/repas", "layout");
  redirect("/repas/recettes");
}

export async function addIngredientAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const recipeId = field(formData, "recipeId");
  const result = await runAction(async () => {
    await service.addIngredient(await getHouseholdContext(), recipeId, {
      name: field(formData, "name"),
      quantity: field(formData, "quantity"),
      unit: field(formData, "unit"),
      category: field(formData, "category") as IngredientInput["category"],
    });
    return undefined;
  });
  if (result.ok) revalidatePath(`/repas/recettes/${recipeId}`);
  return result;
}

export async function deleteIngredientAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const recipeId = await service.deleteIngredient(await getHouseholdContext(), field(formData, "id"));
    revalidatePath(`/repas/recettes/${recipeId}`);
    return undefined;
  });
  return result;
}

export async function planMealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.planMeal(await getHouseholdContext(), {
      day: field(formData, "day"),
      slot: field(formData, "slot") as MealEntryInput["slot"],
      recipeId: field(formData, "recipeId"),
      label: field(formData, "label"),
      notes: field(formData, "notes"),
      childIds: fieldList(formData, "childIds"),
    });
    return undefined;
  });
  if (result.ok) revalidatePath("/repas");
  return result;
}

export async function deleteMealEntryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.deleteMealEntry(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (result.ok) revalidatePath("/repas");
  return result;
}
