"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field } from "@/lib/validation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import * as service from "./service";

type FormState = ActionResult<undefined> | null;

const childInput = (formData: FormData) => ({
  firstName: field(formData, "firstName"),
  birthDate: field(formData, "birthDate"),
  notes: field(formData, "notes"),
});

export async function createChildAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.createChild(await getHouseholdContext(), childInput(formData));
    return undefined;
  });
  if (result.ok) revalidatePath("/enfants");
  return result;
}

export async function updateChildAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = field(formData, "id");
  const result = await runAction(async () => {
    await service.updateChild(await getHouseholdContext(), id, childInput(formData));
    return undefined;
  });
  if (result.ok) revalidatePath("/enfants", "layout");
  return result;
}

export async function deleteChildAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.deleteChild(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/enfants");
  redirect("/enfants");
}

export async function addEntryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const childId = field(formData, "childId");
  const result = await runAction(async () => {
    await service.addEntry(await getHouseholdContext(), childId, {
      kind: field(formData, "kind") as "note",
      title: field(formData, "title"),
      body: field(formData, "body"),
      occurredOn: field(formData, "occurredOn"),
    });
    return undefined;
  });
  if (result.ok) revalidatePath(`/enfants/${childId}`);
  return result;
}

export async function deleteEntryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.deleteEntry(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (result.ok) revalidatePath("/enfants", "layout");
  return result;
}
