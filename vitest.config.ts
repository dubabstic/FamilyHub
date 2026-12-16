import path from "node:path";
import { defineConfig } from "vitest/config";

// Base de test locale (créée par scripts/db/init.sql). Surchargeable par variables d'environnement.
const TEST_DB = "localhost:5432/familyhub_test";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      // « server-only » interdit l'import côté navigateur ; inutile (et bloquant) dans les tests.
      "server-only": path.resolve(__dirname, "tests/support/empty.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/support/global-setup.ts"],
    // Les tests d'intégration partagent une base : on les exécute l'un après l'autre.
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? `postgres://familyhub_app:familyhub_app@${TEST_DB}`,
      TEST_DATABASE_URL_ADMIN:
        process.env.TEST_DATABASE_URL_ADMIN ?? `postgres://familyhub_owner:familyhub_owner@${TEST_DB}`,
      BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-0000",
      BETTER_AUTH_URL: "http://localhost:3000",
      DOCUMENTS_KEY: "dGVzdC1rZXktdGVzdC1rZXktdGVzdC1rZXktMDAwMDA=",
    },
  },
});
