import { describe, expect, it } from "vitest";
import { UI_VERSION_BOOT_SCRIPT, UI_VERSION_STORAGE_KEY, parseUiVersion } from "@/lib/ui-version";

describe("version de l'interface", () => {
  it("garde V1 par défaut et pour toute valeur inconnue", () => {
    expect(parseUiVersion(null)).toBe("v1");
    expect(parseUiVersion("v3")).toBe("v1");
    expect(parseUiVersion("v1")).toBe("v1");
    expect(parseUiVersion("v2")).toBe("v2");
  });

  it("le script de démarrage pose la version mémorisée sur <html>", () => {
    for (const [stored, expected] of [["v2", "v2"], ["v1", "v1"], [null, "v1"], ["n'importe quoi", "v1"]] as const) {
      const dataset: Record<string, string> = {};
      const localStorage = { getItem: (key: string) => (key === UI_VERSION_STORAGE_KEY ? stored : null) };
      new Function("localStorage", "document", UI_VERSION_BOOT_SCRIPT)(localStorage, {
        documentElement: { dataset },
      });
      expect(dataset.uiVersion).toBe(expected);
    }
  });

  it("le script de démarrage ne plante jamais (stockage bloqué)", () => {
    const localStorage = {
      getItem: () => {
        throw new Error("bloqué");
      },
    };
    expect(() => new Function("localStorage", "document", UI_VERSION_BOOT_SCRIPT)(localStorage, {})).not.toThrow();
  });
});
