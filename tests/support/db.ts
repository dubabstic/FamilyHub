import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import type { SessionUser } from "@/server/context-types";

/**
 * Accès « administrateur » à la base de test (rôle propriétaire, non soumis à RLS).
 * Sert uniquement à préparer les données et à vider les tables entre deux tests.
 */
export const adminPool = new Pool({ connectionString: process.env.TEST_DATABASE_URL_ADMIN, max: 2 });

/** Vide toutes les tables de la base de test (nouvelles tables incluses automatiquement). */
export async function resetDatabase() {
  const { rows } = await adminPool.query<{ name: string }>(
    `select format('%I', tablename) as name from pg_tables where schemaname = 'public'`,
  );
  await adminPool.query(`truncate table ${rows.map((r) => r.name).join(", ")} cascade`);
}

export async function createUser(name: string, email = `${name.toLowerCase()}-${randomUUID()}@exemple.fr`) {
  const id = randomUUID();
  await adminPool.query(`insert into "user" (id, name, email) values ($1, $2, $3)`, [id, name, email]);
  return { id, name, email } satisfies SessionUser;
}
