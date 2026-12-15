"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field } from "@/lib/validation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import type { TaskStatus } from "./schema";
import * as service from "./service";
import type { TaskInput } from "./validation";

type FormState = ActionResult<undefined> | null;

const taskInput = (formData: FormData): TaskInput => ({
  title: field(formData, "title"),
  description: field(formData, "description"),
  priority: field(formData, "priority") as TaskInput["priority"],
  dueOn: field(formData, "dueOn"),
  assigneeMemberId: field(formData, "assigneeMemberId"),
});

export async function createTaskAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.createTask(await getHouseholdContext(), taskInput(formData));
    return undefined;
  });
  if (result.ok) revalidatePath("/taches");
  return result;
}

export async function updateTaskAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.updateTask(await getHouseholdContext(), field(formData, "id"), taskInput(formData));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/taches", "layout");
  redirect("/taches");
}

/** L'identifiant reçu est « <tâche>:<statut> ». */
export async function setTaskStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const [id, status] = field(formData, "id").split(":");
    await service.setTaskStatus(await getHouseholdContext(), id ?? "", status as TaskStatus);
    return undefined;
  });
  if (result.ok) {
    revalidatePath("/taches", "layout");
    revalidatePath("/accueil"); // la page d'accueil affiche aussi les tâches
  }
  return result;
}

export async function deleteTaskAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.deleteTask(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/taches", "layout");
  redirect("/taches");
}
