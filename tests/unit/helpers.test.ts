import { describe, expect, it } from "vitest";
import { formatAge } from "@/lib/dates";
import { safeInternalPath } from "@/lib/safe-redirect";
import { generateToken, hashToken } from "@/lib/tokens";

describe("formatAge", () => {
  const today = new Date("2026-12-15T12:00:00Z");
  it("en semaines pour le premier mois", () => {
    expect(formatAge("2026-11-24", today)).toBe("3 semaines");
  });
  it("en mois avant 2 ans", () => {
    expect(formatAge("2026-07-10", today)).toBe("5 mois");
    expect(formatAge("2025-01-15", today)).toBe("23 mois");
  });
  it("en ans et mois ensuite", () => {
    expect(formatAge("2024-09-15", today)).toBe("2 ans et 3 mois");
    expect(formatAge("2022-12-15", today)).toBe("4 ans");
  });
  it("vide pour une date future ou invalide", () => {
    expect(formatAge("2027-01-01", today)).toBe("");
    expect(formatAge("pas-une-date", today)).toBe("");
  });
});

describe("safeInternalPath", () => {
  it("accepte un chemin interne", () => {
    expect(safeInternalPath("/invitation/abc")).toBe("/invitation/abc");
  });
  it("refuse les adresses externes", () => {
    expect(safeInternalPath("https://evil.example", "/")).toBe("/");
    expect(safeInternalPath("//evil.example", "/")).toBe("/");
    expect(safeInternalPath("/\\evil.example", "/")).toBe("/");
    expect(safeInternalPath(null, "/x")).toBe("/x");
  });
});

describe("jetons d'invitation", () => {
  it("font 43 caractères base64url et sont uniques", () => {
    const a = generateToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(generateToken()).not.toBe(a);
  });
  it("l'empreinte est stable et différente du jeton", () => {
    const token = generateToken();
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).not.toContain(token);
  });
});
