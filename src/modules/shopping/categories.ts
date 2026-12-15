/** Rayons des courses : liste fixe en V1 (ordre = ordre d'affichage). */
export const SHOPPING_CATEGORIES = [
  { value: "fruits_legumes", label: "Fruits et légumes" },
  { value: "frais", label: "Frais (crèmerie, œufs)" },
  { value: "boucherie_poisson", label: "Boucherie, poisson" },
  { value: "boulangerie", label: "Boulangerie" },
  { value: "epicerie", label: "Épicerie" },
  { value: "surgeles", label: "Surgelés" },
  { value: "boissons", label: "Boissons" },
  { value: "bebe", label: "Bébé" },
  { value: "hygiene", label: "Hygiène" },
  { value: "maison", label: "Maison" },
  { value: "autre", label: "Autre" },
] as const;

export type ShoppingCategory = (typeof SHOPPING_CATEGORIES)[number]["value"];
export const CATEGORY_VALUES = SHOPPING_CATEGORIES.map((c) => c.value) as [ShoppingCategory, ...ShoppingCategory[]];
export const CATEGORY_LABELS = Object.fromEntries(SHOPPING_CATEGORIES.map((c) => [c.value, c.label])) as Record<
  ShoppingCategory,
  string
>;
