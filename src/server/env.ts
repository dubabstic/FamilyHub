import "server-only";
import { z } from "zod";

/**
 * Variables d'environnement, vérifiées au premier accès.
 * Une valeur manquante ou invalide arrête l'application avec un message clair.
 * Liste complète et explications : .env.example
 */
const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET doit faire au moins 32 caractères."),
  // Adresse publique. Sur Vercel, déduite automatiquement de l'adresse de production si absente.
  BETTER_AUTH_URL: z.url(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    const parsed = envSchema.safeParse({
      ...process.env,
      BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || (vercelUrl ? `https://${vercelUrl}` : undefined),
    });
    if (!parsed.success) {
      const details = parsed.error.issues
        .map((issue) => `  - ${issue.path.join(".")} : ${issue.message}`)
        .join("\n");
      throw new Error(`Variables d'environnement invalides :\n${details}\nVoir .env.example.`);
    }
    cached = parsed.data;
  }
  return cached;
}
