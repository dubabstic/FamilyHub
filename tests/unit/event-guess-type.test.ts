import { describe, expect, it } from "vitest";
import { guessEventType } from "@/modules/calendar/guess-type";

describe("catégorie devinée depuis le titre", () => {
  it.each([
    ["Resto avec Marie", "outing"],
    ["Essentiel en amoureux", "outing"],
    ["Ciné", "outing"],
    ["Piscine bébé nageur", "activity"],
    ["Éveil musical de Hugo", "activity"],
    ["Rendez-vous pédiatre", "medical"],
    ["Consultation ONE", "medical"],
    ["Souper chez Mamie", "family"],
    ["Anniversaire de Louise", "family"],
    ["Coiffeur", "personal"],
  ])("%s → %s", (title, type) => {
    expect(guessEventType(title)).toBe(type);
  });

  it("ne devine rien sans mot connu", () => {
    expect(guessEventType("Truc")).toBeNull();
    expect(guessEventType("")).toBeNull();
  });
});
