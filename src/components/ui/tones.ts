/**
 * Couleurs de catégorie (fond pastel + couleur soutenue), toutes issues des jetons du thème.
 * Les classes sont écrites en entier pour que Tailwind les détecte.
 */
export type Tone = "health" | "kids" | "family" | "meals" | "school" | "outing";

export const TONE_CLASSES: Record<Tone, { badge: string; text: string; ring: string; bar: string; tint: string }> = {
  health: { badge: "bg-health-soft text-health", text: "text-health", ring: "ring-health", bar: "bg-health", tint: "v2:bg-[color-mix(in_srgb,var(--color-health-soft)_70%,var(--color-canvas))]" },
  kids: { badge: "bg-kids-soft text-kids", text: "text-kids", ring: "ring-kids", bar: "bg-kids", tint: "v2:bg-[color-mix(in_srgb,var(--color-kids-soft)_70%,var(--color-canvas))]" },
  family: { badge: "bg-family-soft text-family", text: "text-family", ring: "ring-family", bar: "bg-family", tint: "v2:bg-[color-mix(in_srgb,var(--color-family-soft)_70%,var(--color-canvas))]" },
  meals: { badge: "bg-meals-soft text-meals", text: "text-meals", ring: "ring-meals", bar: "bg-meals", tint: "v2:bg-[color-mix(in_srgb,var(--color-meals-soft)_70%,var(--color-canvas))]" },
  outing: {
    badge: "bg-outing-soft text-outing",
    text: "text-outing",
    ring: "ring-outing",
    bar: "bg-outing",
    tint: "v2:bg-[color-mix(in_srgb,var(--color-outing-soft)_70%,var(--color-canvas))]",
  },
  school: { badge: "bg-school-soft text-school", text: "text-school", ring: "ring-school", bar: "bg-school", tint: "v2:bg-[color-mix(in_srgb,var(--color-school-soft)_70%,var(--color-canvas))]" },
};

const MEMBER_TONES: Tone[] = ["kids", "school", "health", "meals", "family"];

/** Couleur stable attribuée à une personne (calculée à partir de son identifiant). */
export function toneFor(id: string): Tone {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return MEMBER_TONES[hash % MEMBER_TONES.length]!;
}
