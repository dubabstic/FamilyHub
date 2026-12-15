import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/server/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

// En développement, Next.js recharge les modules à chaud : on garde un seul pool de connexions.
const globalForDb = globalThis as unknown as { familyhubPool?: Pool; familyhubDb?: Database };

export function db(): Database {
  if (!globalForDb.familyhubDb) {
    const pool = new Pool({ connectionString: env().DATABASE_URL, max: 10 });
    globalForDb.familyhubPool = pool;
    globalForDb.familyhubDb = drizzle(pool, { schema });
  }
  return globalForDb.familyhubDb;
}

/** Ferme le pool (utilisé par les tests). */
export async function closeDb(): Promise<void> {
  await globalForDb.familyhubPool?.end();
  globalForDb.familyhubPool = undefined;
  globalForDb.familyhubDb = undefined;
}
