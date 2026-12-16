/**
 * Calcul des portions : une recette donne `servings` portions ; pour en préparer `target`,
 * chaque quantité est multipliée par target ÷ servings, puis arrondie à une valeur facile à mesurer.
 */

/** Arrondi lisible : 1 décimale sous 10, entier sous 100, puis à 5 près (ex. 337,5 g → 340 g). */
export function roundQuantity(value: number): number {
  if (value <= 0) return 0;
  if (value < 10) return Math.max(0.1, Math.round(value * 10) / 10);
  if (value < 100) return Math.round(value);
  return Math.round(value / 5) * 5;
}

/** Multiplicateur pour passer de `servings` (1 si inconnu) à `target` portions. */
export function portionFactor(servings: number | null | undefined, target: number): number {
  const base = servings && servings > 0 ? servings : 1;
  return target / base;
}

/** Quantités recalculées ; une quantité absente reste absente (« sel », « 1 pincée »…). */
export function scaleIngredients<T extends { quantity: number | null }>(
  ingredients: readonly T[],
  servings: number | null | undefined,
  target: number,
): T[] {
  const factor = portionFactor(servings, target);
  return ingredients.map((i) => ({ ...i, quantity: i.quantity === null ? null : roundQuantity(i.quantity * factor) }));
}

/** Quantité totale préparée, ex. 6 portions de 150 g → 900 g. */
export function totalAmount(portionSize: number | null, portions: number): number | null {
  return portionSize === null ? null : roundQuantity(portionSize * portions);
}

/** Âge d'un lot en jours, et si le repère doux (2 jours au frigo, 3 mois au congélateur) est dépassé. */
export const STORAGE_HINT_DAYS = { fridge: 2, freezer: 90 } as const;

export function lotAge(preparedOn: string, today: string, storage: keyof typeof STORAGE_HINT_DAYS) {
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(preparedOn)) / 86_400_000));
  return { days, pastHint: days > STORAGE_HINT_DAYS[storage] };
}
