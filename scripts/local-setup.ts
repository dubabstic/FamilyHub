/**
 * Prépare FamilyHub sur un ordinateur, en une commande : pnpm local:setup
 *   1. crée .env.local (avec un secret aléatoire) s'il n'existe pas ;
 *   2. prépare PostgreSQL : avec Docker s'il est ouvert, sinon avec Postgres.app ;
 *   3. applique les migrations.
 * Sans danger si on le relance : rien n'est écrasé.
 */
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

function step(message: string) {
  console.log(`\n▶ ${message}`);
}

step("Fichier de configuration .env.local");
if (existsSync(".env.local")) {
  console.log("  déjà présent, conservé tel quel.");
} else {
  const secret = randomBytes(32).toString("base64");
  const content = readFileSync(".env.example", "utf8").replace(
    /^BETTER_AUTH_SECRET=.*$/m,
    `BETTER_AUTH_SECRET=${secret}`,
  );
  writeFileSync(".env.local", content);
  console.log("  créé, avec un secret généré automatiquement.");
}

step("Démarrage de la base PostgreSQL");
const POSTGRES_APP_PSQL = "/Applications/Postgres.app/Contents/Versions/latest/bin/psql";

function works(command: string): boolean {
  try {
    execSync(command, { stdio: "ignore", timeout: 15_000 });
    return true;
  } catch {
    return false;
  }
}

if (works("docker info")) {
  console.log("  Docker détecté.");
  execSync("docker compose up -d --wait", { stdio: "inherit" });
} else {
  const psql = existsSync(POSTGRES_APP_PSQL) ? `"${POSTGRES_APP_PSQL}"` : "psql";
  if (!works(`${psql} -d postgres -c "select 1"`)) {
    console.error(
      [
        "",
        "✖ Aucune base PostgreSQL trouvée.",
        "  Solution la plus simple sur Mac : installer Postgres.app (https://postgresapp.com),",
        "  l'ouvrir, cliquer sur « Initialize » (ou « Start »), puis relancer : pnpm local:setup",
        "  (Si Postgres.app demande d'autoriser le Terminal, cliquez sur OK.)",
      ].join("\n"),
    );
    process.exit(1);
  }
  console.log("  PostgreSQL détecté (Postgres.app ou installation locale).");
  execSync(`${psql} -d postgres -v ON_ERROR_STOP=1 -q -f scripts/db/init.sql`, { stdio: "inherit" });
}

step("Création des tables");
execSync("pnpm db:migrate", { stdio: "inherit" });

console.log("\n✔ Prêt. Lancez maintenant : pnpm dev   puis ouvrez http://localhost:3000\n");
