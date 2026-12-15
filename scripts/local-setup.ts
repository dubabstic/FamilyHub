/**
 * Prépare FamilyHub sur un ordinateur, en une commande : pnpm local:setup
 *   1. crée .env.local (avec un secret aléatoire) s'il n'existe pas ;
 *   2. démarre PostgreSQL avec Docker et attend qu'il soit prêt ;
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

step("Démarrage de la base PostgreSQL (Docker)");
try {
  execSync("docker compose up -d --wait", { stdio: "inherit" });
} catch {
  console.error(
    "\n✖ Docker ne répond pas. Vérifiez que Docker Desktop est installé ET ouvert, puis relancez : pnpm local:setup",
  );
  process.exit(1);
}

step("Création des tables");
execSync("pnpm db:migrate", { stdio: "inherit" });

console.log("\n✔ Prêt. Lancez maintenant : pnpm dev   puis ouvrez http://localhost:3000\n");
