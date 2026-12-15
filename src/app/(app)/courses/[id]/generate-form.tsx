"use client";

import { useActionState } from "react";
import { Field, FormMessage, SecondaryButton } from "@/components/ui/form";
import { generateFromMealsAction } from "@/modules/shopping/actions";
import { submitKeepingValues } from "@/components/ui/keep-values";

export function GenerateFromMealsForm({ listId, fromDay, toDay }: { listId: string; fromDay: string; toDay: string }) {
  const [state, formAction, pending] = useActionState(generateFromMealsAction, null);
  return (
    <form action={formAction} onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-3">
      <input type="hidden" name="listId" value={listId} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Du" name="fromDay" type="date" required defaultValue={fromDay} />
        <Field label="Au" name="toDay" type="date" required defaultValue={toDay} />
      </div>
      <FormMessage state={state} />
      {state?.ok ? (
        <p role="status" className="rounded-xl bg-health-soft px-3.5 py-2.5 text-meta font-medium text-health">
          {state.data.meals === 0
            ? "Aucun repas planifié sur cette période."
            : `${state.data.added} article(s) ajouté(s)` +
              (state.data.skipped ? `, ${state.data.skipped} déjà dans la liste.` : ".")}
        </p>
      ) : null}
      <SecondaryButton type="submit" disabled={pending}>
        {pending ? "Ajout…" : "Ajouter les ingrédients des repas"}
      </SecondaryButton>
    </form>
  );
}
