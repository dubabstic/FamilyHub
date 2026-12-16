"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext, requireUser } from "@/server/context";
import { env } from "@/server/env";
import * as service from "./service";

export type FormState<T = undefined> = ActionResult<T> | null;

export async function createHouseholdAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const user = await requireUser();
    await service.createHousehold(user, {
      name: String(formData.get("name") ?? ""),
      timezone: String(formData.get("timezone") ?? "Europe/Paris"),
    });
    return undefined;
  });
  if (!result.ok) return result;
  redirect("/accueil");
}

export async function renameHouseholdAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const ctx = await getHouseholdContext();
    await service.renameHousehold(ctx, { name: String(formData.get("name") ?? "") });
    return undefined;
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function setHomeColorAction(color: string): Promise<FormState> {
  const result = await runAction(async () => {
    const ctx = await getHouseholdContext();
    await service.setHomeColor(ctx, { color });
    return undefined;
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function createInvitationAction(
  _prev: FormState<{ link: string; email: string }>,
  formData: FormData,
): Promise<FormState<{ link: string; email: string }>> {
  const result = await runAction(async () => {
    const ctx = await getHouseholdContext();
    const { invitation, token } = await service.createInvitation(ctx, {
      email: String(formData.get("email") ?? ""),
    });
    const link = new URL(`/invitation/${token}`, env().BETTER_AUTH_URL).toString();
    return { link, email: invitation.email };
  });
  if (result.ok) revalidatePath("/famille");
  return result;
}

export async function revokeInvitationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const ctx = await getHouseholdContext();
    await service.revokeInvitation(ctx, String(formData.get("id") ?? ""));
    return undefined;
  });
  if (result.ok) revalidatePath("/famille");
  return result;
}

export async function removeMemberAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const ctx = await getHouseholdContext();
    await service.removeMember(ctx, String(formData.get("id") ?? ""));
    return undefined;
  });
  if (result.ok) revalidatePath("/famille");
  return result;
}

export async function acceptInvitationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const user = await requireUser();
    await service.acceptInvitation(user, String(formData.get("token") ?? ""));
    return undefined;
  });
  if (!result.ok) return result;
  redirect("/accueil");
}
