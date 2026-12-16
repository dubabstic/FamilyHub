/**
 * Lecture d'un article saisi en une seule case (« 2 oignons », « 500 g de farine », « lait »)
 * et choix automatique du rayon. Fonctions pures : utilisables côté serveur comme dans les tests.
 */
import type { ShoppingCategory } from "./categories";
import { CATEGORY_DICTIONARY } from "./dictionary";

export type ParsedItem = { name: string; quantity: number; unit: string | null };

const WORD_NUMBERS: Record<string, number> = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12,
};

/**
 * Unités de mesure reconnues après le nombre, avec leur forme enregistrée.
 * Les contenants (« 2 paquets de pâtes ») restent dans le nom : ils se lisent mieux tels quels.
 */
const UNITS: Record<string, string> = {
  g: "g", gr: "g", gramme: "g", kg: "kg", kilo: "kg", mg: "mg",
  l: "l", litre: "l", cl: "cl", ml: "ml", dl: "dl",
};

/** Minuscules, sans accents ni ponctuation : « Essuie-Tout » → « essuie tout ». */
export function simplify(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Singulier approximatif d'un mot simplifié (« oignons » → « oignon », « choux » → « chou »). */
function singular(word: string): string {
  return word.length > 3 && /[sx]$/.test(word) ? word.slice(0, -1) : word;
}

const STOP_WORDS = new Set(["de", "d", "du", "des", "la", "le", "les", "l", "a", "au", "aux", "en", "pour", "et", "bio"]);

/** Mots utiles d'un nom, simplifiés et au singulier. */
function tokens(text: string): string[] {
  return simplify(text)
    .split(" ")
    .filter((w) => w && !STOP_WORDS.has(w))
    .map(singular);
}

/** Clé de mémoire d'un article : « Pommes de terre » et « pomme de terre » donnent la même. */
export function itemKey(name: string): string {
  return tokens(name).join(" ");
}

function toNumber(text: string): number {
  const n = WORD_NUMBERS[simplify(text)] ?? Number(text.replace(",", "."));
  return Math.round(n * 100) / 100;
}

/**
 * « 2 oignons » → 2 × oignons ; « 500 g de farine » → 500 g farine ; « oignons x3 » → 3 × oignons.
 * Sans nombre, la quantité vaut 1.
 */
export function parseItemText(input: string): ParsedItem {
  const text = input.trim().replace(/\s+/g, " ");
  let quantity: number | null = null;
  let unit: string | null = null;
  let rest = text;

  // Nombre en tête : « 2 », « 1,5 », « 2x », « x2 », « deux », éventuellement suivi d'une unité.
  const lead = /^(?:x\s*)?(\d+(?:[.,]\d+)?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze)(.*)$/i.exec(text);
  if (lead && lead[2]) {
    const number = lead[1]!;
    const separated = /^(\s|\s*[x×]\s)/i.test(lead[2]);
    const after = lead[2].replace(/^\s*(?:[x×]\s+)?/i, "");
    const unitMatch = /^([a-zà-ÿ]+)\.?\s+(?:de\s+|d['’]\s*)?(.+)$/i.exec(after);
    const unitKey = unitMatch ? singular(simplify(unitMatch[1]!)) : "";
    const isDigits = /^\d/.test(number);
    if (unitMatch && unitKey in UNITS && (separated || isDigits)) {
      quantity = toNumber(number);
      unit = UNITS[unitKey]!;
      rest = unitMatch[2]!;
    } else if (separated && after) {
      quantity = toNumber(number);
      rest = after;
    }
  }

  // Nombre en fin : « oignons x3 », « oignons 3x ».
  if (quantity === null) {
    const tail = /^(.*\S)\s+(?:[x×]\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*[x×])$/i.exec(text);
    if (tail) {
      quantity = toNumber(tail[2] ?? tail[3]!);
      rest = tail[1]!;
    }
  }

  const name = rest.trim();
  if (!name || quantity === null || !Number.isFinite(quantity) || quantity <= 0) {
    return { name: text, quantity: 1, unit: null };
  }
  return { name, quantity, unit };
}

/** Mots qui imposent un rayon quel que soit l'article (« pizza surgelée »). */
const FORCING: Record<string, ShoppingCategory> = { surgele: "surgeles", congele: "surgeles" };

const DICTIONARY = new Map<string, ShoppingCategory>(
  Object.entries(CATEGORY_DICTIONARY).flatMap(([category, words]) =>
    words.map((word) => [itemKey(word), category as ShoppingCategory] as const),
  ),
);

/**
 * Devine le rayon d'un article.
 * Ordre : souvenir exact du foyer, puis le plus long groupe de mots connu (souvenirs du foyer,
 * aliments du foyer, puis dictionnaire), en lisant de gauche à droite. Inconnu → « autre ».
 */
export function guessCategory(
  name: string,
  householdWords: ReadonlyMap<string, ShoppingCategory> = new Map(),
): ShoppingCategory {
  const words = tokens(name);
  const key = words.join(" ");
  const remembered = householdWords.get(key);
  if (remembered) return remembered;
  for (const word of words) {
    const forced = FORCING[word];
    if (forced) return forced;
  }
  for (let size = words.length; size >= 1; size--) {
    for (let start = 0; start + size <= words.length; start++) {
      const phrase = words.slice(start, start + size).join(" ");
      const found = householdWords.get(phrase) ?? DICTIONARY.get(phrase);
      if (found) return found;
    }
  }
  return "autre";
}
