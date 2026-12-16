"use client";

import { Plus } from "@/components/icons";
import { useActionState, useEffect, useRef } from "react";
import { FormMessage } from "@/components/ui/form";
import { submitKeepingValues } from "@/components/ui/keep-values";
import { PressButton } from "@/components/ui/press";
import { addItemAction } from "@/modules/shopping/actions";

/**
 * Ajout en une seule case : « 2 oignons », « 500 g de farine », « essuie-tout ».
 * L'app lit la quantité (1 par défaut) et range l'article dans son rayon.
 */
export function AddItemForm({ listId }: { listId: string }) {
  const [state, formAction, pending] = useActionState(addItemAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state?.ok) return;
    formRef.current?.reset();
    formRef.current?.querySelector<HTMLInputElement>("input[name=text]")?.focus();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-2">
      <input type="hidden" name="listId" value={listId} />
      <div className="flex items-center gap-2">
        <input
          name="text"
          required
          maxLength={90}
          autoComplete="off"
          enterKeyHint="done"
          aria-label="Article à ajouter"
          placeholder="Ex. 2 oignons, 500 g de farine"
          className="min-h-11 w-full min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-base text-ink shadow-card transition-colors placeholder:text-ink-faint focus:border-accent focus:outline-none v2:focus:ring-4 v2:focus:ring-accent/15"
        />
        <PressButton
          type="submit"
          disabled={pending}
          aria-label="Ajouter"
          title="Ajouter"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover disabled:opacity-60"
        >
          <Plus size={20} aria-hidden />
        </PressButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
