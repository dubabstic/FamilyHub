import "server-only";
import { idSchema } from "@/lib/validation";
import type { HouseholdContext } from "@/server/context-types";
import { assertMembersInHousehold } from "@/server/db/references";
import { withHousehold } from "@/server/db/tenant";
import { notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as repo from "./repository";
import type { TaskStatus } from "./schema";
import { taskSchema, taskStatusSchema, type TaskInput } from "./validation";

export async function listOpenTasks(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, (tx) => repo.listTasks(tx, ctx.householdId, ["in_progress", "todo"]));
}

export async function listDoneTasks(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, (tx) => repo.listTasks(tx, ctx.householdId, ["done"]));
}

export async function getTask(ctx: HouseholdContext, taskId: string) {
  assertCan(ctx.role, "content.read");
  const id = idSchema.safeParse(taskId);
  if (!id.success) throw notFound("Tâche introuvable.");
  const found = await withHousehold(ctx, (tx) => repo.findTask(tx, ctx.householdId, id.data));
  if (!found) throw notFound("Tâche introuvable.");
  return found;
}

export async function createTask(ctx: HouseholdContext, input: TaskInput) {
  assertCan(ctx.role, "content.write");
  const data = taskSchema.parse(input);
  return withHousehold(ctx, async (tx) => {
    await assertMembersInHousehold(tx, ctx.householdId, data.assigneeMemberId ? [data.assigneeMemberId] : []);
    return repo.insertTask(tx, ctx.householdId, ctx.memberId, data);
  });
}

export async function updateTask(ctx: HouseholdContext, taskId: string, input: TaskInput) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(taskId);
  const data = taskSchema.parse(input);
  await withHousehold(ctx, async (tx) => {
    await assertMembersInHousehold(tx, ctx.householdId, data.assigneeMemberId ? [data.assigneeMemberId] : []);
    if (!(await repo.updateTask(tx, ctx.householdId, id, data))) throw notFound("Tâche introuvable.");
  });
}

export async function setTaskStatus(ctx: HouseholdContext, taskId: string, status: TaskStatus) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(taskId);
  const value = taskStatusSchema.parse(status);
  const done = await withHousehold(ctx, (tx) => repo.setStatus(tx, ctx.householdId, id, value));
  if (!done) throw notFound("Tâche introuvable.");
}

export async function deleteTask(ctx: HouseholdContext, taskId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(taskId);
  const done = await withHousehold(ctx, (tx) => repo.deleteTask(tx, ctx.householdId, id));
  if (!done) throw notFound("Tâche introuvable.");
}
