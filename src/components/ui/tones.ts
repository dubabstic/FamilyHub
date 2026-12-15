/**
 * Couleurs de catégorie (fond pastel + couleur soutenue), toutes issues des jetons du thème.
 * Les classes sont écrites en entier pour que Tailwind les détecte.
 */
export type Tone = "health" | "kids" | "family" | "meals" | "school";

export const TONE_CLASSES: Record<Tone, { badge: string; text: string; ring: string; bar: string }> = {
  health: { badge: "bg-health-soft text-health", text: "text-health", ring: "ring-health", bar: "bg-health" },
  kids: { badge: "bg-kids-soft text-kids", text: "text-kids", ring: "ring-kids", bar: "bg-kids" },
  family: { badge: "bg-family-soft text-family", text: "text-family", ring: "ring-family", bar: "bg-family" },
  meals: { badge: "bg-meals-soft text-meals", text: "text-meals", ring: "ring-meals", bar: "bg-meals" },
  school: { badge: "bg-school-soft text-school", text: "text-school", ring: "ring-school", bar: "bg-school" },
};

const MEMBER_TONES: Tone[] = ["kids", "school", "health", "meals", "family"];

/** Couleur stable attribuée à une personne (calculée à partir de son identifiant). */
export function toneFor(id: string): Tone {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return MEMBER_TONES[hash % MEMBER_TONES.length]!;
}
