"use client";

import { useActionState } from "react";
import { Button, Field, FormMessage } from "@/components/ui/form";
import { createHouseholdAction, type FormState } from "@/modules/households/actions";
import { submitKeepingValues } from "@/components/ui/keep-values";

export function CreateHouseholdForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createHouseholdAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const timezone =
    typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Europe/Paris";
  return (
    <form action={formAction} onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-4">
      <Field label="Nom du foyer" name="name" placeholder="Famille Martin" required errors={errors?.name} />
      <input type="hidden" name="timezone" value={timezone} />
      <FormMessage state={state} />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Création…" : "Créer le foyer"}
      </Button>
    </form>
  );
}
