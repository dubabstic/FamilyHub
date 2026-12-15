import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

/** Applique les migrations sur la base de test avant tous les tests. */
export default async function setup() {
  const url =
    process.env.TEST_DATABASE_URL_ADMIN ??
    "postgres://familyhub_owner:familyhub_owner@localhost:5432/familyhub_test";
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  } finally {
    await pool.end();
  }
}
