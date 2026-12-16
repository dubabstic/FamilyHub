"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field } from "@/lib/validation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as service from "./service";
import { assertDocumentsUnlocked, lockDocuments, signOutOtherDevices, unlockDocuments } from "./unlock";

type FormState = ActionResult<undefined> | null;

export async function unlockDocumentsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const childId = field(formData, "childId");
  return runAction(async () => {
    const ctx = await getHouseholdContext();
    assertCan(ctx.role, "documents.read");
    await unlockDocuments(field(formData, "password"));
    revalidatePath(`/enfants/${childId}/documents`);
    return undefined;
  });
}

export async function lockDocumentsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await lockDocuments();
  revalidatePath(`/enfants/${field(formData, "id")}/documents`);
  return { ok: true, data: undefined };
}

export async function addDocumentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const childId = field(formData, "childId");
  const result = await runAction(async () => {
    await assertDocumentsUnlocked();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw new AppError("VALIDATION", "Choisis une photo ou un PDF.");
    await service.addDocument(
      await getHouseholdContext(),
      childId,
      { title: field(formData, "title"), category: field(formData, "category") as "other", expiresOn: field(formData, "expiresOn") },
      Buffer.from(await file.arrayBuffer()),
    );
    return undefined;
  });
  if (result.ok) revalidatePath(`/enfants/${childId}/documents`);
  return result;
}

export async function deleteDocumentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  let childId = "";
  const result = await runAction(async () => {
    await assertDocumentsUnlocked();
    ({ childId } = await service.deleteDocument(await getHouseholdContext(), field(formData, "id")));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath(`/enfants/${childId}/documents`);
  redirect(`/enfants/${childId}/documents`);
}

export async function signOutOtherDevicesAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const childId = field(formData, "id");
  const result = await runAction(async () => {
    await signOutOtherDevices();
    return undefined;
  });
  if (result.ok) revalidatePath(`/enfants/${childId}/documents`);
  return result;
}
