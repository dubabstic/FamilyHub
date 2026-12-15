import { describe, expect, it } from "vitest";
import { assertCan, can } from "@/server/permissions";

describe("permissions par rôle", () => {
  it("seul le propriétaire gère les membres et le foyer", () => {
    expect(can("owner", "members.invite")).toBe(true);
    expect(can("owner", "members.remove")).toBe(true);
    expect(can("owner", "household.update")).toBe(true);
    expect(can("parent", "members.invite")).toBe(false);
    expect(can("parent", "members.remove")).toBe(false);
    expect(can("parent", "household.update")).toBe(false);
  });

  it("les deux parents lisent et modifient le contenu ; l'aidant ne fait que lire", () => {
    expect(can("owner", "content.write")).toBe(true);
    expect(can("parent", "content.write")).toBe(true);
    expect(can("caregiver", "content.read")).toBe(true);
    expect(can("caregiver", "content.write")).toBe(false);
  });

  it("assertCan lève une erreur FORBIDDEN", () => {
    expect(() => assertCan("parent", "members.invite")).toThrow(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
  });
});
