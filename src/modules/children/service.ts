import "server-only";
import { idSchema } from "@/lib/validation";
import type { HouseholdContext } from "@/server/context-types";
import { withHousehold } from "@/server/db/tenant";
import { notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as repo from "./repository";
import { childEntrySchema, childSchema, type ChildEntryInput, type ChildInput } from "./validation";

export async function listChildren(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, (tx) => repo.listChildren(tx, ctx.householdId));
}

export async function getChild(ctx: HouseholdContext, childId: string) {
  assertCan(ctx.role, "content.read");
  const id = idSchema.safeParse(childId);
  if (!id.success) throw notFound("Enfant introuvable.");
  const found = await withHousehold(ctx, (tx) => repo.findChild(tx, ctx.householdId, id.data));
  if (!found) throw notFound("Enfant introuvable.");
  return found;
}

export async function createChild(ctx: HouseholdContext, input: ChildInput) {
  assertCan(ctx.role, "content.write");
  const data = childSchema.parse(input);
  return withHousehold(ctx, (tx) => repo.insertChild(tx, { householdId: ctx.householdId, ...data }));
}

export async function updateChild(ctx: HouseholdContext, childId: string, input: ChildInput) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(childId);
  const data = childSchema.parse(input);
  const done = await withHousehold(ctx, (tx) => repo.updateChild(tx, ctx.householdId, id, data));
  if (!done) throw notFound("Enfant introuvable.");
}

/** Supprime l'enfant ET tout son historique. */
export async function deleteChild(ctx: HouseholdContext, childId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(childId);
  const done = await withHousehold(ctx, (tx) => repo.deleteChild(tx, ctx.householdId, id));
  if (!done) throw notFound("Enfant introuvable.");
}

export async function listEntries(ctx: HouseholdContext, childId: string) {
  assertCan(ctx.role, "content.read");
  const id = idSchema.parse(childId);
  return withHousehold(ctx, (tx) => repo.listEntries(tx, ctx.householdId, id));
}

export async function addEntry(ctx: HouseholdContext, childId: string, input: ChildEntryInput) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(childId);
  const data = childEntrySchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    if (!(await repo.findChild(tx, ctx.householdId, id))) throw notFound("Enfant introuvable.");
    return repo.insertEntry(tx, {
      householdId: ctx.householdId,
      childId: id,
      authorMemberId: ctx.memberId,
      ...data,
    });
  });
}

export async function deleteEntry(ctx: HouseholdContext, entryId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(entryId);
  const done = await withHousehold(ctx, (tx) => repo.deleteEntry(tx, ctx.householdId, id));
  if (!done) throw notFound("Information introuvable.");
}
