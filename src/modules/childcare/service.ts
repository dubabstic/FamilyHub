import "server-only";
import { addDaysTo, mondayOf } from "@/lib/dates";
import { isoDay } from "@/lib/validation";
import type { HouseholdContext } from "@/server/context-types";
import { assertChildrenInHousehold, assertMembersInHousehold } from "@/server/db/references";
import { withHousehold } from "@/server/db/tenant";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as repo from "./repository";
import { copyWeekSchema, runSchema, type RunInput } from "./validation";

/** Trajets de crèche de `days` jours à partir de `fromDay`. */
export async function listRuns(ctx: HouseholdContext, fromDay: string, days: number) {
  assertCan(ctx.role, "content.read");
  const from = isoDay.parse(fromDay);
  return withHousehold(ctx, (tx) => repo.listRuns(tx, ctx.householdId, from, addDaysTo(from, days - 1)));
}

/** Choisit qui fait un trajet ; `memberId: null` le vide. */
export async function setRun(ctx: HouseholdContext, input: RunInput) {
  assertCan(ctx.role, "content.write");
  const { memberId, ...run } = runSchema.parse(input);
  await withHousehold(ctx, async (tx) => {
    if (memberId === null) return repo.deleteRun(tx, ctx.householdId, run);
    await assertChildrenInHousehold(tx, ctx.householdId, [run.childId]);
    await assertMembersInHousehold(tx, ctx.householdId, [memberId]);
    await repo.saveRun(tx, ctx.householdId, { ...run, memberId });
  });
}

/** Reprend la semaine précédente, sans remplacer ce qui est déjà choisi cette semaine. */
export async function copyPreviousWeek(ctx: HouseholdContext, input: { childId: string; monday: string }) {
  assertCan(ctx.role, "content.write");
  const data = copyWeekSchema.parse(input);
  const monday = mondayOf(data.monday);
  return withHousehold(ctx, async (tx) => {
    const previous = await repo.listRuns(tx, ctx.householdId, addDaysTo(monday, -7), addDaysTo(monday, -1));
    const runs = previous
      .filter((r) => r.childId === data.childId)
      .map((r) => ({ childId: r.childId, day: addDaysTo(r.day, 7), kind: r.kind, memberId: r.memberId }));
    if (runs.length === 0) throw new AppError("VALIDATION", "Rien n'était prévu la semaine précédente.");
    return repo.insertMissingRuns(tx, ctx.householdId, runs);
  });
}
