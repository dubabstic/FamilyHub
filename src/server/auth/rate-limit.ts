import "server-only";
import { sql } from "drizzle-orm";
import { hashToken } from "@/lib/tokens";
import { db } from "@/server/db/client";
import { AppError } from "@/server/errors";

/**
 * Limite le nombre de tentatives de connexion / d'inscription.
 *
 * Pourquoi ici et pas dans Better Auth : son limiteur intégré ne s'applique qu'aux requêtes
 * HTTP passant par /api/auth. Nos formulaires appellent Better Auth depuis des Server Actions,
 * qui contournent ce limiteur. Les compteurs sont en base pour fonctionner aussi sur Vercel
 * (plusieurs instances, pas de mémoire partagée).
 */
export type RateRule = { scope: string; max: number; windowSeconds: number };

export const RULES = {
  signInPerEmail: { scope: "signin:email", max: 10, windowSeconds: 15 * 60 },
  signInPerIp: { scope: "signin:ip", max: 30, windowSeconds: 15 * 60 },
  signUpPerIp: { scope: "signup:ip", max: 10, windowSeconds: 60 * 60 },
  // Mot de passe redemandé pour ouvrir les documents des enfants.
  documentsUnlockPerUser: { scope: "documents-unlock:user", max: 5, windowSeconds: 15 * 60 },
} as const satisfies Record<string, RateRule>;

/** Compte une tentative ; lève RATE_LIMITED si la limite de la fenêtre est dépassée. */
export async function consumeAttempt(rule: RateRule, identifier: string): Promise<void> {
  const key = `${rule.scope}:${hashToken(identifier.trim().toLowerCase())}`;
  const result = await db().execute<{ count: number }>(sql`
    INSERT INTO auth_rate_limit (key, count, window_start)
    VALUES (${key}, 1, now())
    ON CONFLICT (key) DO UPDATE SET
      count = CASE
        WHEN auth_rate_limit.window_start < now() - make_interval(secs => ${rule.windowSeconds})
        THEN 1 ELSE auth_rate_limit.count + 1 END,
      window_start = CASE
        WHEN auth_rate_limit.window_start < now() - make_interval(secs => ${rule.windowSeconds})
        THEN now() ELSE auth_rate_limit.window_start END
    RETURNING count
  `);
  // Ménage occasionnel des vieux compteurs.
  if (Math.random() < 0.01) {
    await db().execute(sql`DELETE FROM auth_rate_limit WHERE window_start < now() - interval '1 day'`);
  }
  const count = Number(result.rows[0]?.count ?? 0);
  if (count > rule.max) {
    const minutes = Math.ceil(rule.windowSeconds / 60);
    throw new AppError(
      "RATE_LIMITED",
      `Trop de tentatives. Pour votre sécurité, réessayez dans ${minutes} minutes environ.`,
    );
  }
}

/** Adresse IP du visiteur (Vercel et la plupart des hébergeurs renseignent x-forwarded-for). */
export function clientIp(h: Headers): string {
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "inconnue";
}
