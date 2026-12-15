"use client";

import { type ReactNode, useActionState, useEffect, useRef } from "react";
import type { ActionResult } from "@/server/action";
import { Button } from "./form";
import { submitKeepingValues } from "@/components/ui/keep-values";


/**
 * Formulaire générique branché sur une Server Action :
 * affiche l'erreur générale et les erreurs par champ, et se vide après succès si demandé.
 */
export function ActionForm<T>({
  action,
  children,
  submitLabel,
  pendingLabel = "Enregistrement…",
  labels = {},
  resetOnSuccess = false,
  className = "flex flex-col gap-3",
}: {
  action: (prev: ActionResult<T> | null, formData: FormData) => Promise<ActionResult<T> | null>;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  labels?: Record<string, string>;
  resetOnSuccess?: boolean;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<ActionResult<T> | null, FormData>(action, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  const fieldErrors = state && !state.ok ? Object.entries(state.fieldErrors ?? {}) : [];

  return (
    <form ref={formRef} action={formAction} onSubmit={submitKeepingValues(formAction)} className={className}>
      {children}
      {state && !state.ok ? (
        <div role="alert" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-meta font-medium text-danger">
          <p>{state.message}</p>
          {fieldErrors.length > 0 ? (
            <ul className="list-disc pl-5">
              {fieldErrors.map(([key, messages]) => (
                <li key={key}>
                  {labels[key] ?? key} : {messages.join(" ")}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <div>
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
