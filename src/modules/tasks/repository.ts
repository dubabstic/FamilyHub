import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { householdMember } from "@/modules/households/schema";
import type { Tx } from "@/server/db/tenant";
import { task, type TaskPriority, type TaskStatus } from "./schema";

const columns = {
  id: task.id,
  title: task.title,
  description: task.description,
  status: task.status,
  priority: task.priority,
  dueOn: task.dueOn,
  assigneeMemberId: task.assigneeMemberId,
  assigneeName: householdMember.displayName,
  completedAt: task.completedAt,
  createdAt: task.createdAt,
};

/** Tâches par statut ; ouvertes triées par échéance (sans échéance en dernier) puis priorité. */
export function listTasks(tx: Tx, householdId: string, statuses: readonly TaskStatus[]) {
  return tx
    .select(columns)
    .from(task)
    .leftJoin(householdMember, eq(householdMember.id, task.assigneeMemberId))
    .where(and(eq(task.householdId, householdId), inArray(task.status, [...statuses])))
    .orderBy(
      sql`${task.dueOn} asc nulls last`,
      sql`case ${task.priority} when 'high' then 0 when 'normal' then 1 else 2 end`,
      desc(task.completedAt),
      asc(task.createdAt),
    );
}

export async function findTask(tx: Tx, householdId: string, id: string) {
  const [row] = await tx
    .select(columns)
    .from(task)
    .leftJoin(householdMember, eq(householdMember.id, task.assigneeMemberId))
    .where(and(eq(task.householdId, householdId), eq(task.id, id)));
  return row;
}

type TaskValues = {
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueOn: string | null;
  assigneeMemberId: string | null;
};

export async function insertTask(tx: Tx, householdId: string, createdByMemberId: string, values: TaskValues) {
  const [row] = await tx.insert(task).values({ householdId, createdByMemberId, ...values }).returning();
  return row!;
}

export async function updateTask(tx: Tx, householdId: string, id: string, values: TaskValues) {
  const rows = await tx
    .update(task)
    .set(values)
    .where(and(eq(task.householdId, householdId), eq(task.id, id)))
    .returning({ id: task.id });
  return rows.length > 0;
}

export async function setStatus(tx: Tx, householdId: string, id: string, status: TaskStatus) {
  const rows = await tx
    .update(task)
    .set({ status, completedAt: status === "done" ? new Date() : null })
    .where(and(eq(task.householdId, householdId), eq(task.id, id)))
    .returning({ id: task.id });
  return rows.length > 0;
}

export async function deleteTask(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(task)
    .where(and(eq(task.householdId, householdId), eq(task.id, id)))
    .returning({ id: task.id });
  return rows.length > 0;
}
