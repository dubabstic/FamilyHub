import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/server/db/client";
import { env } from "@/server/env";
import { account, session, user, verification } from "./schema";
import { SESSION_MAX_AGE_SECONDS } from "./session-config";

function createAuth() {
  const config = env();
  return betterAuth({
    appName: "FamilyHub",
    baseURL: config.BETTER_AUTH_URL,
    secret: config.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db(), {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: true,
      // Pas de service d'email en V1 : l'adresse n'est pas encore vérifiée.
      requireEmailVerification: false,
    },
    session: {
      expiresIn: SESSION_MAX_AGE_SECONDS, // 30 jours
      updateAge: 60 * 60 * 24, // prolongée au plus une fois par jour
    },
    // nextCookies doit rester le dernier plugin : il pose les cookies depuis les Server Actions.
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as unknown as { familyhubAuth?: Auth };

/** Instance Better Auth, créée au premier appel (pas au chargement du module). */
export function auth(): Auth {
  globalForAuth.familyhubAuth ??= createAuth();
  return globalForAuth.familyhubAuth;
}
