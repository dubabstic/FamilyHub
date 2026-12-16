"use client";

import { ArrowRight } from "@/components/icons";
import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, FormMessage } from "@/components/ui/form";
import { type AuthFormState, signInAction, signUpAction } from "@/server/auth/actions";
import { submitKeepingValues } from "@/components/ui/keep-values";

export function AuthForm({ mode, next }: { mode: "signin" | "signup"; next?: string }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    mode === "signup" ? signUpAction : signInAction,
    null,
  );
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const query = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <form action={formAction} onSubmit={submitKeepingValues(formAction)} className="flex flex-col gap-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {mode === "signup" ? (
        <Field label="Prénom" name="name" autoComplete="given-name" required errors={errors?.name} />
      ) : null}
      <Field label="Email" name="email" type="email" autoComplete="email" required errors={errors?.email} />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        minLength={mode === "signup" ? 10 : undefined}
        required
        errors={errors?.password}
      />
      <FormMessage state={state} />
      <Button type="submit" disabled={pending} className="w-full v2:min-h-12">
        {pending ? "Patientez…" : mode === "signup" ? "Créer mon compte" : "Se connecter"}
        {pending ? null : <ArrowRight size={18} aria-hidden className="hidden v2:inline" />}
      </Button>
      {mode === "signup" ? (
        <p className="text-center text-sm text-ink-soft">
          Déjà un compte ?{" "}
          <Link className="font-semibold text-accent hover:text-accent-hover" href={`/connexion${query}`}>
            Se connecter
          </Link>
        </p>
      ) : (
        <p className="text-center text-sm text-ink-soft">
          Pas encore de compte ?{" "}
          <Link className="font-semibold text-accent hover:text-accent-hover" href={`/inscription${query}`}>
            Créer un compte
          </Link>
        </p>
      )}
    </form>
  );
}
