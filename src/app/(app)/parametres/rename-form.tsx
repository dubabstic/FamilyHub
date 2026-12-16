"use client";

import { useActionState } from "react";
import { Field, FormMessage, SecondaryButton } from "@/components/ui/form";
import { type FormState, renameHouseholdAction } from "@/modules/households/actions";
import { submitKeepingValues } from "@/components/ui/keep-values";

export function RenameHouseholdForm({ name }: { name: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(renameHouseholdAction, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={formAction} onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-2">
      <Field label="Nom du foyer" name="name" defaultValue={name} required errors={errors?.name} />
      <FormMessage state={state} />
      <div>
        <SecondaryButton type="submit" disabled={pending}>
          {pending ? "Enregistrement…" : "Renommer"}
        </SecondaryButton>
      </div>
    </form>
  );
}
