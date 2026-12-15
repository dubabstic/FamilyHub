"use server";

import { revalidatePath } from "next/cache";
import { field } from "@/lib/validation";
import { type ActionResult, runAction } from "@/server/action";
import { getHouseholdContext } from "@/server/context";
import * as service from "./service";
import type { RunInput } from "./validation";

type FormState = ActionResult<undefined> | null;

function refreshScreens() {
  revalidatePath("/agenda", "layout");
  revalidatePath("/accueil");
}

export async function setRunAction(input: RunInput): Promise<ActionResult<undefined>> {
  const result = await runAction(async () => {
    await service.setRun(await getHouseholdContext(), input);
    return undefined;
  });
  refreshScreens();
  return result;
}

/** « id » contient l'enfant et le lundi de la semaine à remplir : « enfant:AAAA-MM-JJ ». */
export async function copyPreviousWeekAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await runAction(async () => {
    const [childId = "", monday = ""] = field(formData, "id").split(":");
    await service.copyPreviousWeek(await getHouseholdContext(), { childId, monday });
    return undefined;
  });
  if (result.ok) refreshScreens();
  return result;
}
