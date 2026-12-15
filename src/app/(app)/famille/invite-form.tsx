"use client";

import { useActionState, useState } from "react";
import { Button, Field, FormMessage, SecondaryButton } from "@/components/ui/form";
import { createInvitationAction, type FormState } from "@/modules/households/actions";
import { submitKeepingValues } from "@/components/ui/keep-values";

type InviteState = FormState<{ link: string; email: string }>;

export function InviteForm() {
  const [state, formAction, pending] = useActionState<InviteState, FormData>(createInvitationAction, null);
  const [copied, setCopied] = useState(false);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <div className="flex flex-col gap-3">
      <form action={formAction} onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-3">
        <Field label="Email de l'autre parent" name="email" type="email" required errors={errors?.email} />
        <FormMessage state={state} />
        <Button type="submit" disabled={pending}>
          {pending ? "Création…" : "Créer le lien d'invitation"}
        </Button>
      </form>
      {state?.ok ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-health-soft p-4 text-sm text-ink">
          <p>
            Lien à envoyer à <strong>{state.data.email}</strong> (valable 7 jours, une seule utilisation) :
          </p>
          <input
            readOnly
            value={state.data.link}
            aria-label="Lien d'invitation"
            className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-mono text-xs text-ink"
            onFocus={(event) => event.currentTarget.select()}
          />
          <SecondaryButton
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(state.data.link);
              setCopied(true);
            }}
          >
            {copied ? "Lien copié" : "Copier le lien"}
          </SecondaryButton>
          <p className="text-meta text-ink-soft">Ce lien ne sera plus affiché ensuite : copiez-le maintenant.</p>
        </div>
      ) : null}
    </div>
  );
}
