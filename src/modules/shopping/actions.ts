"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field } from "@/lib/validation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import * as service from "./service";
import type { ItemEditInput } from "./validation";

type FormState<T = undefined> = ActionResult<T> | null;

export async function createListAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let id = "";
  const result = await runAction(async () => {
    id = (await service.createList(await getHouseholdContext(), { name: field(formData, "name") })).id;
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/courses", "layout");
  redirect(`/courses/${id}`);
}

export async function deleteListAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.deleteList(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/courses", "layout");
  redirect("/courses");
}

export async function addItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const listId = field(formData, "listId");
  const result = await runAction(async () => {
    await service.addItem(await getHouseholdContext(), listId, { text: field(formData, "text") });
    return undefined;
  });
  if (result.ok) revalidatePath(`/courses/${listId}`);
  return result;
}

export async function updateItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction(async () => {
    const listId = await service.updateItem(await getHouseholdContext(), field(formData, "id"), {
      text: field(formData, "text"),
      category: field(formData, "category") as ItemEditInput["category"],
    });
    revalidatePath(`/courses/${listId}`);
    return undefined;
  });
}

/** L'identifiant reçu est « <article>:1 » pour cocher, « <article>:0 » pour décocher. */
export async function toggleItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction(async () => {
    const [id, value] = field(formData, "id").split(":");
    const listId = await service.setChecked(await getHouseholdContext(), id ?? "", value === "1");
    revalidatePath(`/courses/${listId}`);
    return undefined;
  });
}

export async function deleteItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction(async () => {
    const listId = await service.deleteItem(await getHouseholdContext(), field(formData, "id"));
    revalidatePath(`/courses/${listId}`);
    return undefined;
  });
}

export async function clearCheckedAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const listId = field(formData, "id");
  const result = await runAction(async () => {
    await service.clearChecked(await getHouseholdContext(), listId);
    return undefined;
  });
  if (result.ok) revalidatePath(`/courses/${listId}`);
  return result;
}

export async function generateFromMealsAction(
  _prev: FormState<{ added: number; skipped: number; meals: number }>,
  formData: FormData,
): Promise<FormState<{ added: number; skipped: number; meals: number }>> {
  const listId = field(formData, "listId");
  const result = await runAction(async () =>
    service.generateFromMealPlan(await getHouseholdContext(), listId, {
      fromDay: field(formData, "fromDay"),
      toDay: field(formData, "toDay"),
    }),
  );
  if (result.ok) revalidatePath(`/courses/${listId}`);
  return result;
}
