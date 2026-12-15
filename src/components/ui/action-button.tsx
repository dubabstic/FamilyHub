"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/server/action";
import { FormMessage, SecondaryButton } from "./form";

type State = ActionResult<undefined> | null;

/** Petit bouton qui déclenche une Server Action sur un identifiant et affiche l'éventuelle erreur. */
export function ActionButton({
  action,
  id,
  label,
  pendingLabel = "…",
}: {
  action: (prev: State, formData: FormData) => Promise<State>;
  id: string;
  label: string;
  pendingLabel?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <SecondaryButton type="submit" disabled={pending}>
        {pending ? pendingLabel : label}
      </SecondaryButton>
      <FormMessage state={state} />
    </form>
  );
}
