"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeInternalPath } from "@/lib/safe-redirect";
import { type ActionResult, runAction } from "@/server/action";
import { AppError } from "@/server/errors";
import { auth } from "./auth";
import { clientIp, consumeAttempt, RULES } from "./rate-limit";
import { signInSchema, signUpSchema } from "./validation";

const AUTH_MESSAGES: Record<string, string> = {
  USER_ALREADY_EXISTS: "Un compte existe déjà avec cette adresse.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Un compte existe déjà avec cette adresse.",
  INVALID_EMAIL_OR_PASSWORD: "Email ou mot de passe incorrect.",
  PASSWORD_TOO_SHORT: "Mot de passe trop court (10 caractères minimum).",
  PASSWORD_TOO_LONG: "Mot de passe trop long.",
  INVALID_EMAIL: "Adresse email invalide.",
};

/** Traduit les erreurs de Better Auth en messages compréhensibles. */
function toAppError(error: unknown): never {
  if (isAPIError(error)) {
    const code = typeof error.body?.code === "string" ? error.body.code : "";
    const message =
      AUTH_MESSAGES[code] ??
      (error.statusCode === 429
        ? "Trop de tentatives. Patientez une minute avant de réessayer."
        : "Connexion impossible pour le moment.");
    throw new AppError("VALIDATION", message);
  }
  throw error;
}

export type AuthFormState = ActionResult<undefined> | null;

export async function signUpAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const result = await runAction(async () => {
    const body = signUpSchema.parse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    });
    const h = await headers();
    await consumeAttempt(RULES.signUpPerIp, clientIp(h));
    await auth()
      .api.signUpEmail({ body, headers: h })
      .catch(toAppError);
    return undefined;
  });
  if (!result.ok) return result;
  redirect(safeInternalPath(formData.get("next"), "/"));
}

export async function signInAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const result = await runAction(async () => {
    const body = signInSchema.parse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
    const h = await headers();
    await consumeAttempt(RULES.signInPerIp, clientIp(h));
    await consumeAttempt(RULES.signInPerEmail, body.email);
    await auth()
      .api.signInEmail({ body, headers: h })
      .catch(toAppError);
    return undefined;
  });
  if (!result.ok) return result;
  redirect(safeInternalPath(formData.get("next"), "/"));
}

export async function signOutAction(): Promise<void> {
  await auth().api.signOut({ headers: await headers() });
  redirect("/connexion");
}
