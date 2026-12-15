import { describe, expect, it } from "vitest";
import { DEFAULT_FOODS, FOOD_GROUPS, GROUP_LIMITS, MEAL_IDEAS, mealLabel } from "@/modules/meals/foods";
import { suggestMix } from "@/modules/meals/mix";

const foods = DEFAULT_FOODS.map((f) => ({ id: f.name, name: f.name, group: f.group }));
const groupOf = (id: string) => foods.find((f) => f.id === id)!.group;
/** Hasard reproductible. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}
const together = (a: string, b: string) => MEAL_IDEAS.some((idea) => idea.includes(a) && idea.includes(b));

describe("idées de repas", () => {
  it("les 30 mélanges n'utilisent que des aliments connus et respectent les limites", () => {
    expect(MEAL_IDEAS).toHaveLength(30);
    for (const idea of MEAL_IDEAS) {
      expect(idea.every((name) => foods.some((f) => f.id === name)), idea.join()).toBe(true);
      for (const g of FOOD_GROUPS) expect(idea.filter((n) => groupOf(n) === g).length).toBeLessThanOrEqual(GROUP_LIMITS[g]);
    }
  });

  it("écrit le nom dans l'ordre légumes, féculent, protéine", () => {
    const pick = (...names: string[]) => names.map((n) => foods.find((f) => f.id === n)!);
    expect(mealLabel(pick("Poulet", "Riz", "Brocoli", "Carotte"))).toBe("Brocoli + carotte + riz + poulet");
    expect(mealLabel(pick("Œuf bien cuit", "Épinards"))).toBe("Épinards + œuf bien cuit");
  });
});

describe("Mélanger", () => {
  it("ne propose que des associations présentes dans la liste, et varie", () => {
    const random = seeded(1);
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const mix = suggestMix({ foods, random })!;
      mix.forEach((a, x) => mix.slice(x + 1).forEach((b) => expect(together(a, b), `${a} + ${b}`).toBe(true)));
      for (const g of FOOD_GROUPS) expect(mix.filter((n) => groupOf(n) === g).length).toBeLessThanOrEqual(GROUP_LIMITS[g]);
      seen.add([...mix].sort().join());
    }
    expect(seen.size).toBeGreaterThan(20);
  });

  it("garde les aliments choisis, même dans une association absente de la liste", () => {
    const random = seeded(2);
    for (let i = 0; i < 20; i++) {
      expect(suggestMix({ foods, lockedIds: ["Saumon"], random })).toContain("Saumon");
      expect(suggestMix({ foods, lockedIds: ["Jambon", "Riz"], random })).toEqual(expect.arrayContaining(["Jambon", "Riz"]));
    }
  });

  it("ne repropose ni un repas récent, ni le mélange affiché ; null s'il n'y a plus d'idée", () => {
    const few = foods.filter((f) => ["Panais", "Butternut", "Poulet"].includes(f.id));
    const all = ["Panais", "Butternut", "Poulet"];
    expect([...suggestMix({ foods: few })!].sort()).toEqual([...all].sort());
    expect(suggestMix({ foods: few, recentMeals: [all] })).toHaveLength(2);
    expect(
      suggestMix({ foods: few, recentMeals: [all, ["Panais", "Poulet"]], currentIds: ["Butternut", "Poulet"] }),
    ).toBeNull();
  });

  it("un aliment ajouté à la main n'est proposé que si on le garde", () => {
    const withPeas = [...foods, { id: "Petits pois", name: "Petits pois", group: "vegetable" as const }];
    const random = seeded(3);
    for (let i = 0; i < 30; i++) expect(suggestMix({ foods: withPeas, random })).not.toContain("Petits pois");
    expect(suggestMix({ foods: withPeas, lockedIds: ["Petits pois"], random })).toContain("Petits pois");
  });
});
