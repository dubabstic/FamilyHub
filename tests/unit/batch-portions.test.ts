import { describe, expect, it } from "vitest";
import { lotAge, portionFactor, roundQuantity, scaleIngredients, totalAmount } from "@/modules/batch/portions";

describe("calcul des portions", () => {
  it("arrondit à des valeurs faciles à mesurer", () => {
    expect(roundQuantity(0.75)).toBe(0.8);
    expect(roundQuantity(0.01)).toBe(0.1);
    expect(roundQuantity(37.4)).toBe(37);
    expect(roundQuantity(337.5)).toBe(340);
    expect(roundQuantity(0)).toBe(0);
  });

  it("recalcule les ingrédients d'une recette pour 4 en 6 portions (×1,5)", () => {
    expect(portionFactor(4, 6)).toBe(1.5);
    const scaled = scaleIngredients(
      [
        { name: "Carottes", quantity: 300, unit: "g" },
        { name: "Lait", quantity: 0.5, unit: "l" },
        { name: "Sel", quantity: null, unit: null },
      ],
      4,
      6,
    );
    expect(scaled.map((i) => i.quantity)).toEqual([450, 0.8, null]);
  });

  it("sans nombre de portions connu, la recette compte pour 1 portion", () => {
    expect(portionFactor(null, 4)).toBe(4);
    expect(scaleIngredients([{ quantity: 2 }], undefined, 3)[0]!.quantity).toBe(6);
  });

  it("quantité totale et repère d'âge des lots", () => {
    expect(totalAmount(150, 6)).toBe(900);
    expect(totalAmount(null, 6)).toBeNull();
    expect(lotAge("2026-12-14", "2026-12-16", "fridge")).toEqual({ days: 2, pastHint: false });
    expect(lotAge("2026-12-13", "2026-12-16", "fridge")).toEqual({ days: 3, pastHint: true });
    expect(lotAge("2026-10-01", "2026-12-16", "freezer").pastHint).toBe(false);
    expect(lotAge("2026-09-01", "2026-12-16", "freezer").pastHint).toBe(true);
  });
});
