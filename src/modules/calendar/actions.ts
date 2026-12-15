"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { field, fieldList } from "@/lib/validation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import * as service from "./service";
import type { EventInput } from "./validation";

type FormState = ActionResult<undefined> | null;

const eventInput = (formData: FormData): EventInput => ({
  title: field(formData, "title"),
  type: field(formData, "type") as EventInput["type"],
  allDay: formData.get("allDay") === "on",
  startDate: field(formData, "startDate"),
  startTime: field(formData, "startTime"),
  endDate: field(formData, "endDate"),
  endTime: field(formData, "endTime"),
  location: field(formData, "location"),
  notes: field(formData, "notes"),
  assigneeIds: fieldList(formData, "assigneeIds"),
  childIds: fieldList(formData, "childIds"),
});

export async function createEventAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.createEvent(await getHouseholdContext(), eventInput(formData));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/agenda");
  redirect(`/agenda?du=${field(formData, "startDate")}`);
}

export async function updateEventAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.updateEvent(await getHouseholdContext(), field(formData, "id"), eventInput(formData));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/agenda", "layout");
  redirect(`/agenda?du=${field(formData, "startDate")}`);
}

export async function deleteEventAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    await service.deleteEvent(await getHouseholdContext(), field(formData, "id"));
    return undefined;
  });
  if (!result.ok) return result;
  revalidatePath("/agenda", "layout");
  redirect("/agenda");
}
