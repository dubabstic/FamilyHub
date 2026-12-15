/**
 * Aliments de départ et idées de mélanges donnés par la famille (15/12/2026).
 * Les aliments sont copiés dans chaque foyer à la première ouverture de « Composer un repas ».
 */
import type { ShoppingCategory } from "@/modules/shopping/categories";

export const FOOD_GROUPS = ["vegetable", "starch", "protein", "fruit"] as const;
export type FoodGroup = (typeof FOOD_GROUPS)[number];

/** Nombre d'aliments qu'un repas peut contenir dans chaque famille. */
export const GROUP_LIMITS: Record<FoodGroup, number> = { vegetable: 2, starch: 1, protein: 1, fruit: 1 };

/** Rayon des courses par défaut pour un aliment ajouté à la main. */
export const GROUP_CATEGORY: Record<FoodGroup, ShoppingCategory> = {
  vegetable: "fruits_legumes",
  starch: "epicerie",
  protein: "boucherie_poisson",
  fruit: "fruits_legumes",
};

const VEGETABLES = [
  "Panais", "Carotte", "Butternut", "Navet", "Poireau", "Potimarron", "Potiron", "Courge spaghetti", "Chou-fleur",
  "Brocoli", "Céleri-rave", "Épinards", "Chicons", "Chou rouge", "Chou vert", "Chou de Bruxelles", "Fenouil",
  "Betterave", "Salsifis", "Topinambour", "Blette", "Courgette",
];

export const DEFAULT_FOODS: { name: string; group: FoodGroup; category: ShoppingCategory }[] = [
  ...VEGETABLES.map((name) => ({ name, group: "vegetable" as const, category: "fruits_legumes" as const })),
  { name: "Pomme de terre", group: "starch", category: "fruits_legumes" },
  { name: "Patate douce", group: "starch", category: "fruits_legumes" },
  { name: "Riz", group: "starch", category: "epicerie" },
  { name: "Semoule", group: "starch", category: "epicerie" },
  { name: "Poulet", group: "protein", category: "boucherie_poisson" },
  { name: "Dinde", group: "protein", category: "boucherie_poisson" },
  { name: "Poisson", group: "protein", category: "boucherie_poisson" },
  { name: "Saumon", group: "protein", category: "boucherie_poisson" },
  { name: "Œuf bien cuit", group: "protein", category: "frais" },
  { name: "Jambon", group: "protein", category: "boucherie_poisson" },
  { name: "Lentilles corail", group: "protein", category: "epicerie" },
  { name: "Pomme", group: "fruit", category: "fruits_legumes" },
];

/** Les 30 mélanges de départ. Deux aliments « vont ensemble » s'ils sont réunis dans l'un d'eux. */
export const MEAL_IDEAS: readonly (readonly string[])[] = [
  ["Panais", "Carotte", "Pomme de terre"],
  ["Panais", "Butternut", "Poulet"],
  ["Carotte", "Navet", "Dinde"],
  ["Butternut", "Poireau", "Poulet"],
  ["Potimarron", "Lentilles corail"],
  ["Potimarron", "Carotte", "Riz"],
  ["Chou-fleur", "Pomme de terre", "Poisson"],
  ["Brocoli", "Patate douce", "Saumon"],
  ["Céleri-rave", "Carotte", "Dinde"],
  ["Céleri-rave", "Pomme de terre", "Poulet"],
  ["Épinards", "Patate douce", "Œuf bien cuit"],
  ["Épinards", "Pomme de terre", "Poisson"],
  ["Poireau", "Pomme de terre", "Jambon"],
  ["Poireau", "Panais", "Poulet"],
  ["Chicons", "Pomme de terre", "Dinde"],
  ["Chicons", "Carotte", "Poulet"],
  ["Chou rouge", "Pomme", "Pomme de terre", "Dinde"],
  ["Chou vert", "Carotte", "Pomme de terre"],
  ["Chou de Bruxelles", "Patate douce", "Poulet"],
  ["Brocoli", "Carotte", "Riz", "Poulet"],
  ["Fenouil", "Carotte", "Poisson"],
  ["Betterave", "Pomme de terre", "Œuf bien cuit"],
  ["Navet", "Carotte", "Semoule", "Poulet"],
  ["Salsifis", "Pomme de terre", "Dinde"],
  ["Topinambour", "Carotte", "Poulet"],
  ["Courge spaghetti", "Carotte", "Poisson"],
  ["Potiron", "Panais", "Lentilles corail"],
  ["Blette", "Pomme de terre", "Poulet"],
  ["Chou-fleur", "Brocoli", "Pomme de terre"],
  ["Carotte", "Courgette", "Riz", "Dinde"],
];

/** « Panais + butternut + poulet », dans l'ordre légumes, féculent, protéine, fruit. */
export function mealLabel(foods: readonly { name: string; group: FoodGroup }[]): string {
  const text = [...foods]
    .sort((a, b) => FOOD_GROUPS.indexOf(a.group) - FOOD_GROUPS.indexOf(b.group))
    .map((f) => f.name.charAt(0).toLowerCase() + f.name.slice(1))
    .join(" + ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
