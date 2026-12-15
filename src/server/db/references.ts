import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { child } from "@/modules/children/schema";
import { householdMember } from "@/modules/households/schema";
import { AppError } from "@/server/errors";
import type { Tx } from "./tenant";

/**
 * Vérifie que des membres / enfants appartiennent bien au foyer, avec un message clair.
 * (La base le garantit aussi via les clés étrangères « même foyer ».)
 */
export async function assertMembersInHousehold(tx: Tx, householdId: string, ids: readonly string[]) {
  if (ids.length === 0) return;
  const found = await tx
    .select({ id: householdMember.id })
    .from(householdMember)
    .where(and(eq(householdMember.householdId, householdId), inArray(householdMember.id, [...ids])));
  if (found.length !== new Set(ids).size) {
    throw new AppError("VALIDATION", "Un des membres choisis ne fait pas partie du foyer.");
  }
}

export async function assertChildrenInHousehold(tx: Tx, householdId: string, ids: readonly string[]) {
  if (ids.length === 0) return;
  const found = await tx
    .select({ id: child.id })
    .from(child)
    .where(and(eq(child.householdId, householdId), inArray(child.id, [...ids])));
  if (found.length !== new Set(ids).size) {
    throw new AppError("VALIDATION", "Un des enfants choisis ne fait pas partie du foyer.");
  }
}
