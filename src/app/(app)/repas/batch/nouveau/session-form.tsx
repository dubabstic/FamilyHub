"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { CheckboxGroup, Field, Select, TextArea } from "@/components/ui/form";
import { Stepper } from "@/components/ui/stepper";
import { cn } from "@/lib/cn";
import { formatQuantity } from "@/lib/format";
import { createSessionAction } from "@/modules/batch/actions";
import { scaleIngredients, totalAmount } from "@/modules/batch/portions";
import { MEAL_MOMENT_LABELS } from "@/modules/meals/labels";

type Recipe = {
  id: string;
  name: string;
  forBaby: boolean;
  moment: "meal" | "snack";
  servings: number | null;
  portionSize: number | null;
  portionUnit: string | null;
  ingredients: { id: string; name: string; quantity: number | null; unit: string | null }[];
};
type Option = { value: string; label: string };

const LABELS = {
  recipeId: "Recette",
  label: "Préparation",
  moment: "Pour",
  fridgePortions: "Portions",
  freezerPortions: "Congélateur",
  preparedOn: "Date",
  portionSize: "Taille d'une portion",
  portionUnit: "Unité",
  childIds: "Enfants",
  shoppingListId: "Courses",
  notes: "Note",
};

/** Formulaire d'une session : recette, repas/goûter, portions frigo + congélateur, calcul en direct. */
export function SessionForm({
  today,
  initialRecipeId,
  recipes,
  kids,
  lists,
}: {
  today: string;
  initialRecipeId: string;
  recipes: Recipe[];
  kids: Option[];
  lists: Option[];
}) {
  const initial = recipes.find((r) => r.id === initialRecipeId);
  const [recipeId, setRecipeId] = useState(initialRecipeId);
  const [moment, setMoment] = useState<"meal" | "snack">(initial?.moment ?? "meal");
  const [fridge, setFridge] = useState(2);
  const [freezer, setFreezer] = useState(4);
  const [toShopping, setToShopping] = useState(false);
  const recipe = recipes.find((r) => r.id === recipeId);
  const total = fridge + freezer;
  const scaled = recipe ? scaleIngredients(recipe.ingredients, recipe.servings, total) : [];
  const amount = recipe ? totalAmount(recipe.portionSize, total) : null;

  const recipeOptions = [
    { value: "", label: "Nom libre (sans recette)" },
    ...recipes.map((r) => ({ value: r.id, label: r.forBaby ? `${r.name} · bébé` : r.name })),
  ];

  return (
    <ActionForm action={createSessionAction} submitLabel="Enregistrer le lot" labels={LABELS} className="flex flex-col gap-4">
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card v2:rounded-3xl">
        <Select
          label="Recette"
          name="recipeId"
          value={recipeId}
          onChange={(e) => {
            const next = recipes.find((r) => r.id === e.target.value);
            setRecipeId(e.target.value);
            if (next) setMoment(next.moment);
          }}
          options={recipeOptions}
        />
        {recipe ? null : (
          <Field label="Préparation" name="label" maxLength={120} placeholder="Ex. purée carotte-patate" required />
        )}
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-meta font-medium text-ink-soft v2:font-semibold v2:text-ink">Pour</legend>
          <div className="flex rounded-full bg-muted p-1">
            {(["meal", "snack"] as const).map((m) => (
              <label key={m} className="flex-1 cursor-pointer">
                <input type="radio" name="moment" value={m} checked={moment === m} onChange={() => setMoment(m)} className="peer sr-only" />
                <span className="flex min-h-10 items-center justify-center rounded-full text-sm font-semibold text-ink-soft transition-colors peer-checked:bg-accent peer-checked:text-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                  {MEAL_MOMENT_LABELS[m]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Stepper label="Au frigo" name="fridgePortions" value={fridge} onChange={setFridge} />
          <Stepper label="Au congélateur" name="freezerPortions" value={freezer} onChange={setFreezer} />
        </div>
        <p className="rounded-xl bg-meals-soft px-3.5 py-2.5 text-sm text-ink">
          <strong>
            {total} {moment === "snack" ? "goûter" : "repas"}
            {total > 1 && moment === "snack" ? "s" : ""}
          </strong>{" "}
          à préparer
          {amount !== null && recipe ? ` · ${formatQuantity(amount, recipe.portionUnit)} en tout` : ""}
        </p>
        <CheckboxGroup
          label="Pour quel enfant ?"
          name="childIds"
          options={kids}
          defaultValues={kids.length === 1 ? [kids[0]!.value] : []}
        />
      </section>

      {recipe ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card v2:rounded-3xl">
          <h2 className="text-h2 font-semibold text-ink">Ingrédients pour {total} portions</h2>
          {scaled.length === 0 ? (
            <p className="text-sm text-ink-soft">Cette recette n&apos;a pas encore d&apos;ingrédients.</p>
          ) : (
            <>
              {!recipe.servings ? (
                <p className="text-meta text-ink-soft">
                  La recette ne dit pas pour combien de portions elle est : elle compte ici pour 1 portion.
                </p>
              ) : null}
              <ul className="flex flex-col divide-y divide-line">
                {scaled.map((i) => (
                  <li key={i.id} className="flex justify-between gap-3 py-2 text-sm">
                    <span className="text-ink">{i.name}</span>
                    <span className="font-semibold text-ink tabular-nums">{formatQuantity(i.quantity, i.unit)}</span>
                  </li>
                ))}
              </ul>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
                <input
                  type="checkbox"
                  name="toShopping"
                  checked={toShopping}
                  onChange={(e) => setToShopping(e.target.checked)}
                  className="h-5 w-5 rounded"
                />
                Ajouter ces ingrédients aux courses
              </label>
              {toShopping && lists.length > 1 ? <Select label="Liste" name="shoppingListId" options={lists} /> : null}
              {toShopping && lists.length === 1 ? <input type="hidden" name="shoppingListId" value={lists[0]!.value} /> : null}
            </>
          )}
        </section>
      ) : null}

      <details className="group rounded-2xl border border-line bg-surface shadow-card v2:rounded-3xl [&_summary::-webkit-details-marker]:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 text-sm font-semibold text-ink-soft">
          Plus d&apos;options (date, taille d&apos;une portion, note)
        </summary>
        <div className={cn("flex flex-col gap-3 px-4 pb-4")}>
          <Field label="Préparé le" name="preparedOn" type="date" defaultValue={today} required />
          <div className="grid grid-cols-2 gap-3">
            <Field
              key={`size-${recipeId}`}
              label="Taille d'une portion"
              name="portionSize"
              inputMode="decimal"
              placeholder="150"
              defaultValue={recipe?.portionSize?.toString() ?? ""}
            />
            <Field
              key={`unit-${recipeId}`}
              label="Unité"
              name="portionUnit"
              maxLength={20}
              placeholder="g, pot…"
              defaultValue={recipe?.portionUnit ?? ""}
            />
          </div>
          <TextArea label="Note (facultatif)" name="notes" rows={2} maxLength={500} placeholder="Ex. sans sel, texture lisse" />
        </div>
      </details>
    </ActionForm>
  );
}
