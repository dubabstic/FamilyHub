import "server-only";
import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { isAPIError } from "better-auth/api";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/server/auth/auth";
import { consumeAttempt, RULES } from "@/server/auth/rate-limit";
import { AppError } from "@/server/errors";
import { env } from "@/server/env";

/**
 * « Coffre » des documents : même connecté, il faut retaper son mot de passe pour les voir.
 * Après un mot de passe correct, un cookie signé ouvre le coffre pendant 10 minutes,
 * uniquement pour CETTE session (il ne sert à rien sur un autre appareil ou après déconnexion).
 */
export const UNLOCK_MINUTES = 10;
const COOKIE_NAME = "fh_documents_unlock";

function signingKey(): Buffer {
  return Buffer.from(
    hkdfSync("sha256", env().BETTER_AUTH_SECRET, "familyhub", "child-documents-unlock-v1", 32),
  );
}

function sign(payload: string): string {
  return createHmac("sha256", signingKey()).update(payload).digest("base64url");
}

/** Valeur du cookie : session, utilisateur, heure de fin, signature. */
export function makeUnlockToken(sessionId: string, userId: string, expiresAtMs: number): string {
  const payload = `${sessionId}.${userId}.${expiresAtMs}`;
  return `${expiresAtMs}.${sign(payload)}`;
}

export function verifyUnlockToken(token: string | undefined, sessionId: string, userId: string, nowMs: number) {
  if (!token) return false;
  const [expires, signature] = token.split(".");
  const expiresAtMs = Number(expires);
  if (!signature || !Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs) return false;
  if (expiresAtMs > nowMs + UNLOCK_MINUTES * 60_000 + 5_000) return false;
  const expected = Buffer.from(sign(`${sessionId}.${userId}.${expiresAtMs}`));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

const currentSession = cache(async () => auth().api.getSession({ headers: await headers() }));

/** Le coffre est-il ouvert pour la session en cours ? */
export async function isDocumentsUnlocked(): Promise<boolean> {
  const session = await currentSession();
  if (!session) return false;
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return verifyUnlockToken(token, session.session.id, session.user.id, Date.now());
}

export async function assertDocumentsUnlocked(): Promise<void> {
  if (!(await isDocumentsUnlocked())) {
    throw new AppError("FORBIDDEN", "Pour ta sécurité, retape ton mot de passe pour voir les documents.");
  }
}

/** Vérifie le mot de passe puis ouvre le coffre pour 10 minutes. */
export async function unlockDocuments(password: string): Promise<void> {
  const h = await headers();
  const session = await auth().api.getSession({ headers: h });
  if (!session) throw new AppError("UNAUTHENTICATED", "Veuillez vous connecter.");
  await consumeAttempt(RULES.documentsUnlockPerUser, session.user.id);
  try {
    await auth().api.verifyPassword({ body: { password }, headers: h });
  } catch (error) {
    if (isAPIError(error)) throw new AppError("VALIDATION", "Mot de passe incorrect.");
    throw error;
  }
  const expiresAtMs = Date.now() + UNLOCK_MINUTES * 60_000;
  (await cookies()).set(COOKIE_NAME, makeUnlockToken(session.session.id, session.user.id, expiresAtMs), {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: UNLOCK_MINUTES * 60,
  });
}

export async function lockDocuments(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

/** Téléphone perdu : déconnecte tous les AUTRES appareils et referme le coffre. */
export async function signOutOtherDevices(): Promise<void> {
  await auth().api.revokeOtherSessions({ headers: await headers() });
  await lockDocuments();
}
