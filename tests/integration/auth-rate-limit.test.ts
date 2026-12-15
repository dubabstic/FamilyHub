import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { consumeAttempt } from "@/server/auth/rate-limit";
import { closeDb } from "@/server/db/client";
import { adminPool, resetDatabase } from "../support/db";

beforeEach(resetDatabase);
afterAll(async () => {
  await closeDb();
  await adminPool.end();
});

describe("limite de tentatives de connexion", () => {
  const rule = { scope: "test", max: 3, windowSeconds: 60 };

  it("bloque au-delà du maximum, par identifiant", async () => {
    for (let i = 0; i < 3; i++) await consumeAttempt(rule, "alice@exemple.fr");
    await expect(consumeAttempt(rule, "ALICE@exemple.fr ")).rejects.toMatchObject({ code: "RATE_LIMITED" });
    // Un autre identifiant n'est pas touché.
    await expect(consumeAttempt(rule, "bob@exemple.fr")).resolves.toBeUndefined();
  });

  it("repart à zéro quand la fenêtre est passée", async () => {
    for (let i = 0; i < 3; i++) await consumeAttempt(rule, "alice@exemple.fr");
    await adminPool.query("UPDATE auth_rate_limit SET window_start = now() - interval '2 minutes'");
    await expect(consumeAttempt(rule, "alice@exemple.fr")).resolves.toBeUndefined();
  });

  it("ne stocke jamais l'email en clair", async () => {
    await consumeAttempt(rule, "alice@exemple.fr");
    const { rows } = await adminPool.query("SELECT key FROM auth_rate_limit");
    expect(rows[0].key).not.toContain("alice");
  });
});
