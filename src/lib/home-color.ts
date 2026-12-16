/**
 * Couleur du bandeau d'accueil (V2) : 10 teintes au choix, l'orange des boutons ne change pas.
 * Commune au foyer (colonne household.home_color), posée sur l'enveloppe des pages connectées
 * (data-home-color) ; globals.css en déduit --color-plum en V2.
 */
export const HOME_COLORS = [
  { id: "prune", label: "Prune", hex: "#261935" },
  { id: "nuit", label: "Nuit", hex: "#1c2740" },
  { id: "ocean", label: "Océan", hex: "#174a5a" },
  { id: "foret", label: "Forêt", hex: "#1d3d33" },
  { id: "sauge", label: "Sauge", hex: "#47634f" },
  { id: "olive", label: "Olive", hex: "#55531f" },
  { id: "bleu-roi", label: "Bleu roi", hex: "#1f4f9a" },
  { id: "framboise", label: "Framboise", hex: "#7d2647" },
  { id: "aubergine", label: "Aubergine", hex: "#4a1f4f" },
  { id: "ardoise", label: "Ardoise", hex: "#33363d" },
] as const;

export type HomeColor = (typeof HOME_COLORS)[number]["id"];
export const DEFAULT_HOME_COLOR: HomeColor = "prune";
export const HOME_COLOR_IDS = HOME_COLORS.map((c) => c.id) as [HomeColor, ...HomeColor[]];

export function parseHomeColor(value: unknown): HomeColor {
  return HOME_COLORS.some((c) => c.id === value) ? (value as HomeColor) : DEFAULT_HOME_COLOR;
}
