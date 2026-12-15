"use client";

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
      <Button type="submit" disabled={pending}>
        {pending ? "Patientez…" : mode === "signup" ? "Créer mon compte" : "Se connecter"}
      </Button>
      {mode === "signup" ? (
        <p className="text-sm">
          Déjà un compte ?{" "}
          <Link className="underline" href={`/connexion${query}`}>
            Se connecter
          </Link>
        </p>
      ) : (
        <p className="text-sm">
          Pas encore de compte ?{" "}
          <Link className="underline" href={`/inscription${query}`}>
            Créer un compte
          </Link>
        </p>
      )}
    </form>
  );
}
