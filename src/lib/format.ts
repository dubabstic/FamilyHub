/** « 250 g », « 0,5 l », « 3 », ou rien si pas de quantité. */
export function formatQuantity(quantity: number | null, unit: string | null): string {
  if (quantity === null) return unit ?? "";
  const number = quantity.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
  return unit ? `${number} ${unit}` : number;
}
