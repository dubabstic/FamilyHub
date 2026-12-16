"use client";

import { useActionState, useState } from "react";
import { CookingPot, ShoppingCart } from "@/components/icons";
import { Button, ButtonLink, FormMessage, Select } from "@/components/ui/form";
import { Stepper } from "@/components/ui/stepper";
import { formatQuantity } from "@/lib/format";
import { addRecipeToShoppingAction } from "@/modules/batch/actions";
import { scaleIngredients, totalAmount } from "@/modules/batch/portions";

/** « Pour combien de portions ? » : quantités recalculées, envoi aux courses, lancement d'un batch. */
export function PortionCalculator({
  recipeId,
  servings,
  portionSize,
  portionUnit,
  ingredients,
  lists,
  canWrite,
}: {
  recipeId: string;
  servings: number | null;
  portionSize: number | null;
  portionUnit: string | null;
  ingredients: { id: string; name: string; quantity: number | null; unit: string | null }[];
  lists: { value: string; label: string }[];
  canWrite: boolean;
}) {
  const [portions, setPortions] = useState(servings ?? 1);
  const [state, formAction, pending] = useActionState(addRecipeToShoppingAction, null);
  const scaled = scaleIngredients(ingredients, servings, portions);
  const amount = totalAmount(portionSize, portions);
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card v2:rounded-3xl v2:p-5">
      <h2 className="text-h2 font-semibold text-ink">Pour combien de portions ?</h2>
      <div className="flex items-end justify-between gap-3">
        <Stepper label="Portions" value={portions} onChange={setPortions} min={1} />
        {amount !== null ? (
          <p className="pb-2 text-sm text-ink-soft">
            {formatQuantity(portionSize, portionUnit)} × {portions} = <strong className="text-ink">{formatQuantity(amount, portionUnit)}</strong>
          </p>
        ) : null}
      </div>
      {!servings ? (
        <p className="text-meta text-ink-soft">Indique le nombre de portions de la recette (plus bas) pour un calcul juste.</p>
      ) : null}
      <ul className="flex flex-col divide-y divide-line">
        {scaled.map((i) => (
          <li key={i.id} className="flex justify-between gap-3 py-2 text-sm">
            <span className="text-ink">{i.name}</span>
            <span className="font-semibold text-ink tabular-nums">{formatQuantity(i.quantity, i.unit) || "—"}</span>
          </li>
        ))}
      </ul>
      {canWrite ? (
        <div className="flex flex-col gap-2">
          <form action={formAction} className="flex flex-col gap-2">
            <input type="hidden" name="recipeId" value={recipeId} />
            <input type="hidden" name="portions" value={portions} />
            {lists.length > 1 ? (
              <Select label="Liste" name="listId" options={lists} />
            ) : (
              <input type="hidden" name="listId" value={lists[0]?.value ?? ""} />
            )}
            <Button type="submit" disabled={pending} className="w-full">
              <ShoppingCart size={18} aria-hidden /> {pending ? "Ajout…" : "Ajouter aux courses"}
            </Button>
            <FormMessage state={state} />
            {state?.ok && !pending ? (
              <p role="status" className="text-meta font-medium text-health">
                {state.data.added} article{state.data.added > 1 ? "s" : ""} ajouté{state.data.added > 1 ? "s" : ""}
                {state.data.skipped > 0 ? ` (${state.data.skipped} déjà dans la liste)` : ""}.
              </p>
            ) : null}
          </form>
          <ButtonLink variant="outline" href={`/repas/batch/nouveau?recette=${recipeId}`} className="w-full">
            <CookingPot size={18} aria-hidden /> Lancer un batch
          </ButtonLink>
        </div>
      ) : null}
    </section>
  );
}
