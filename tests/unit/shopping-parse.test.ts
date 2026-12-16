import { describe, expect, it } from "vitest";
import { guessCategory, itemKey, parseItemText } from "@/modules/shopping/parse";
import { CATEGORY_DICTIONARY } from "@/modules/shopping/dictionary";

describe("parseItemText", () => {
  it.each([
    ["2 oignons", { name: "oignons", quantity: 2, unit: null }],
    ["1 poivrons", { name: "poivrons", quantity: 1, unit: null }],
    ["poivron", { name: "poivron", quantity: 1, unit: null }],
    ["  Essuie-tout  ", { name: "Essuie-tout", quantity: 1, unit: null }],
    ["500 g de farine", { name: "farine", quantity: 500, unit: "g" }],
    ["500g farine", { name: "farine", quantity: 500, unit: "g" }],
    ["1,5 kg de pommes", { name: "pommes", quantity: 1.5, unit: "kg" }],
    ["2 l lait", { name: "lait", quantity: 2, unit: "l" }],
    ["1 kg d'oranges", { name: "oranges", quantity: 1, unit: "kg" }],
    ["3x yaourts", { name: "yaourts", quantity: 3, unit: null }],
    ["3 x yaourts", { name: "yaourts", quantity: 3, unit: null }],
    ["yaourts x3", { name: "yaourts", quantity: 3, unit: null }],
    ["deux baguettes", { name: "baguettes", quantity: 2, unit: null }],
    ["2 paquets de pâtes", { name: "paquets de pâtes", quantity: 2, unit: null }],
    ["couches taille 4", { name: "couches taille 4", quantity: 1, unit: null }],
    ["7up", { name: "7up", quantity: 1, unit: null }],
    ["12", { name: "12", quantity: 1, unit: null }],
    ["unique", { name: "unique", quantity: 1, unit: null }],
  ])("%s", (text, expected) => {
    expect(parseItemText(text)).toEqual(expected);
  });
});

describe("guessCategory", () => {
  it.each([
    ["poivrons", "fruits_legumes"],
    ["Oignons", "fruits_legumes"],
    ["essuie-tout", "hygiene"],
    ["Essuie tout", "hygiene"],
    ["pommes de terre", "fruits_legumes"],
    ["lait", "frais"],
    ["lait de coco", "epicerie"],
    ["jus d'orange", "boissons"],
    ["paquets de pâtes", "epicerie"],
    ["pizza surgelée", "surgeles"],
    ["couches taille 4", "bebe"],
    ["filets de saumon", "boucherie_poisson"],
    ["eau de javel", "maison"],
    ["tablette de chocolat", "epicerie"],
    ["œufs", "frais"],
    ["chicons", "fruits_legumes"],
    ["truc inconnu", "autre"],
  ])("%s → %s", (name, category) => {
    expect(guessCategory(name)).toBe(category);
  });

  it("donne la priorité aux souvenirs du foyer", () => {
    const memory = new Map([[itemKey("Pain de mie"), "epicerie" as const]]);
    expect(guessCategory("pains de mie", memory)).toBe("epicerie");
    expect(guessCategory("baguette", memory)).toBe("boulangerie");
  });

  it("n'a pas de mot rangé dans deux rayons à la fois", () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const [category, words] of Object.entries(CATEGORY_DICTIONARY)) {
      for (const word of words) {
        const key = itemKey(word);
        if (seen.has(key) && seen.get(key) !== category) clashes.push(`${word} (${seen.get(key)} / ${category})`);
        seen.set(key, category);
      }
    }
    expect(clashes).toEqual([]);
  });
});
