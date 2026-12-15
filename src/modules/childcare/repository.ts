import "server-only";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { child } from "@/modules/children/schema";
import { householdMember } from "@/modules/households/schema";
import type { Tx } from "@/server/db/tenant";
import { childcareRun, type ChildcareRunKind } from "./schema";

type RunValues = { childId: string; day: string; kind: ChildcareRunKind; memberId: string };

/** Trajets de la période (bornes incluses), dans l'ordre : jour, dépose, retour. */
export function listRuns(tx: Tx, householdId: string, fromDay: string, toDay: string) {
  return tx
    .select({
      childId: childcareRun.childId,
      childName: child.firstName,
      day: childcareRun.day,
      kind: childcareRun.kind,
      memberId: childcareRun.memberId,
      memberName: householdMember.displayName,
    })
    .from(childcareRun)
    .innerJoin(child, eq(child.id, childcareRun.childId))
    .innerJoin(householdMember, eq(householdMember.id, childcareRun.memberId))
    .where(and(eq(childcareRun.householdId, householdId), gte(childcareRun.day, fromDay), lte(childcareRun.day, toDay)))
    .orderBy(asc(childcareRun.day), asc(childcareRun.kind), asc(child.firstName));
}

export async function saveRun(tx: Tx, householdId: string, values: RunValues) {
  await tx
    .insert(childcareRun)
    .values({ householdId, ...values })
    .onConflictDoUpdate({
      target: [childcareRun.childId, childcareRun.day, childcareRun.kind],
      set: { memberId: values.memberId, updatedAt: new Date() },
    });
}

/** Ajoute des trajets sans toucher à ceux déjà choisis ; renvoie le nombre ajouté. */
export async function insertMissingRuns(tx: Tx, householdId: string, runs: RunValues[]) {
  if (runs.length === 0) return 0;
  const rows = await tx
    .insert(childcareRun)
    .values(runs.map((run) => ({ householdId, ...run })))
    .onConflictDoNothing()
    .returning({ day: childcareRun.day });
  return rows.length;
}

export async function deleteRun(tx: Tx, householdId: string, run: Omit<RunValues, "memberId">) {
  await tx
    .delete(childcareRun)
    .where(
      and(
        eq(childcareRun.householdId, householdId),
        eq(childcareRun.childId, run.childId),
        eq(childcareRun.day, run.day),
        eq(childcareRun.kind, run.kind),
      ),
    );
}
