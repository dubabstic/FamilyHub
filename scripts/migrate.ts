/**
 * Applique les migrations SQL du dossier drizzle/ avec le rôle propriétaire.
 * Usage : pnpm db:migrate  (ou DATABASE_URL_ADMIN=... pnpm db:migrate)
 */
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function main() {
  // Les prévisualisations Vercel (branches) partagent la base de production : elles ne migrent jamais.
  // Seul le déploiement de production (fusion dans main) met la base à jour.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    console.log(`Migrations ignorées (déploiement « ${process.env.VERCEL_ENV} »).`);
    return;
  }
  const url = process.env.DATABASE_URL_ADMIN;
  if (!url) throw new Error("DATABASE_URL_ADMIN manquant.");
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
    console.log("Migrations appliquées.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
