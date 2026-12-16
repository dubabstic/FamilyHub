"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field, fieldList } from "@/lib/validation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import * as service from "./service";
import { ADULTS_VALUE, type FoodInput, type IngredientInput, type MealEntryInput } from "./validation";

/** Le champ « Pour » mêle la case Adultes et les enfants cochés. */
function forWhom(formData: FormData) {
  const values = fieldList(formData, "childIds");
  return { forAdults: values.includes(ADULTS_VALUE), childIds: values.filter((v) => v !== ADULTS_VALUE) };
}

type FormState = ActionResult<undefined> | null;

const recipeInput = (formData: FormData) => ({
  name: field(formData, "name"),
  instructions: field(formData, "instructions"),
  prepMinutes: field(formData, "prepMinutes"),
  servings: field(formData, "servings"),
  isFavorite: formData.get("isFavorite") === "on",
  forBaby: formData.get("forBaby") === "on",
  moment: (field(formData, "moment") || "meal") as "meal" | "snack",
  portionSize: field(formData, "portionSize"),
  portionUnit: field(formData, "portionUnit"),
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

/**
 * Enregistre un repas depuis la carte d'un jour : « mode » dit s'il vient des aliments, d'une recette
 * ou d'un texte libre ; « id » est vide pour un nouveau repas.
 */
export async function saveMealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const ctx = await getHouseholdContext();
    const id = field(formData, "id") || undefined;
    const mode = field(formData, "mode");
    const common = {
      day: field(formData, "day"),
      slot: field(formData, "slot") as MealEntryInput["slot"],
      notes: field(formData, "notes"),
      ...forWhom(formData),
    };
    if (mode === "foods") {
      await service.composeMeal(ctx, { ...common, foodIds: fieldList(formData, "foodIds") }, id);
    } else {
      await service.planMeal(
        ctx,
        mode === "recipe"
          ? { ...common, recipeId: field(formData, "recipeId") }
          : { ...common, label: field(formData, "label") },
        id,
      );
    }
    return undefined;
  });
  if (result.ok) revalidatePath("/repas", "layout");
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

export async function composeMealAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.composeMeal(await getHouseholdContext(), {
      day: field(formData, "day"),
      slot: field(formData, "slot") as MealEntryInput["slot"],
      foodIds: fieldList(formData, "foodIds"),
      ...forWhom(formData),
    });
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/repas", "layout");
  revalidatePath("/accueil");
  redirect(`/repas?semaine=${field(formData, "day")}`);
}

export async function addFoodAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.addFood(await getHouseholdContext(), {
      name: field(formData, "name"),
      group: field(formData, "group") as FoodInput["group"],
    });
    return undefined;
  });
  if (result.ok) revalidatePath("/repas/composer");
  return result;
}

/** « id » contient l'aliment et le choix : « aliment:1 » pour masquer, « aliment:0 » pour réafficher. */
export async function setFoodHiddenAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const [id, value] = field(formData, "id").split(":");
    await service.setFoodHidden(await getHouseholdContext(), id ?? "", value === "1");
    return undefined;
  });
  if (result.ok) revalidatePath("/repas/composer");
  return result;
}
