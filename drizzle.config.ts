import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });
import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL_ADMIN;
if (!url) {
  throw new Error("DATABASE_URL_ADMIN manquant : les migrations utilisent le rôle propriétaire.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
  entities: { roles: true },
  strict: true,
  verbose: true,
});
