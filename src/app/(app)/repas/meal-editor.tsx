"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { CheckboxGroup, Field, Select } from "@/components/ui/form";
import { PillButton, PillGroup } from "@/components/ui/sliding-pill";
import { saveMealAction } from "@/modules/meals/actions";
import { MEAL_FIELD_LABELS, MEAL_SLOT_LABELS } from "@/modules/meals/labels";
import { ADULTS_VALUE, MEAL_SLOTS } from "@/modules/meals/validation";
import { type ComposedMeal, type Food, FoodChoices, MixSummary, useMealMix } from "./food-picker";

export type Option = { value: string; label: string };
type Slot = (typeof MEAL_SLOTS)[number];
export type PlannedMeal = {
  id: string;
  slot: Slot;
  label: string;
  recipeId: string | null;
  notes: string | null;
  forAdults: boolean;
  children: { id: string; name: string }[];
  foodIds: string[];
};

const MODES = [
  { key: "foods", label: "Aliments" },
  { key: "recipe", label: "Recette" },
  { key: "text", label: "Texte libre" },
] as const;
type Mode = (typeof MODES)[number]["key"];

/** Pour qui est un repas : la ligne Adultes ou la ligne Bébé de la semaine. */
export type Audience = "adults" | "baby";

/** Cases « Pour » cochées d'office : celles du repas, ou celles de la ligne où on l'ajoute. */
function defaultEaters(meal: PlannedMeal | undefined, audience: Audience, kids: Option[]) {
  if (meal) return [...(meal.forAdults ? [ADULTS_VALUE] : []), ...meal.children.map((c) => c.id)];
  if (audience === "adults" || kids.length === 0) return [ADULTS_VALUE];
  return kids.length === 1 ? [kids[0]!.value] : [];
}

function modeOf(meal: PlannedMeal | undefined): Mode {
  if (!meal || meal.foodIds.length > 0) return "foods";
  return meal.recipeId ? "recipe" : "text";
}

/** Crée un repas pour ce jour, ou modifie `meal` avec ses choix actuels déjà remplis. */
export function MealEditor({
  day,
  meal,
  usedSlots,
  foods,
  otherMeals,
  recipes,
  kids,
  audience,
}: {
  day: string;
  meal?: PlannedMeal;
  /** Ligne où l'on ajoute le repas : règle les cases « Pour » d'un nouveau repas. */
  audience: Audience;
  /** Moments déjà pris ce jour-là, pour proposer le suivant. */
  usedSlots: Slot[];
  foods: Food[];
  otherMeals: ComposedMeal[];
  recipes: Option[];
  kids: Option[];
}) {
  const [mode, setMode] = useState<Mode>(modeOf(meal));
  const mix = useMealMix({ foods, meals: otherMeals, day, initialIds: meal?.foodIds ?? [] });
  const freeSlot = (["lunch", "dinner"] as const).find((slot) => !usedSlots.includes(slot)) ?? "lunch";

  return (
    <ActionForm
      action={saveMealAction}
      submitLabel={meal ? "Enregistrer" : "Ajouter ce repas"}
      labels={MEAL_FIELD_LABELS}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="id" value={meal?.id ?? ""} />
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="mode" value={mode} />

      <div role="group" aria-label="Façon de choisir le repas" className="flex rounded-full bg-muted p-1">
        <PillGroup id="choix-du-repas" active={mode}>
          {MODES.map((m) => (
            <PillButton
              key={m.key}
              value={m.key}
              onClick={() => setMode(m.key)}
              pillClassName="rounded-full bg-accent shadow-accent"
              className="flex min-h-9 flex-1 items-center justify-center rounded-full px-2 text-meta font-semibold text-ink-soft transition-colors not-data-active:hover:text-ink data-active:text-on-accent"
            >
              {m.label}
            </PillButton>
          ))}
        </PillGroup>
      </div>

      {mode === "foods" ? (
        <>
          {mix.selectedIds.map((id) => (
            <input key={id} type="hidden" name="foodIds" value={id} />
          ))}
          <MixSummary mix={mix} />
          <FoodChoices mix={mix} />
        </>
      ) : mode === "recipe" ? (
        recipes.length > 0 ? (
          <div className="flex flex-col gap-2">
            <Select
              label="Recette"
              name="recipeId"
              defaultValue={meal?.recipeId ?? ""}
              options={[{ value: "", label: "Choisir une recette" }, ...recipes]}
            />
            {meal?.recipeId ? (
              <Link href={`/repas/recettes/${meal.recipeId}`} className="text-meta font-semibold text-accent">
                Voir la recette
              </Link>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-ink-soft">
            Pas encore de recette.{" "}
            <Link href="/repas/recettes?nouvelle=1#nouvelle" className="font-semibold text-accent">
              Créer une recette
            </Link>
          </p>
        )
      ) : (
        <Field
          label="Repas"
          name="label"
          maxLength={120}
          required
          placeholder="Ex. restes, pique-nique"
          defaultValue={meal?.label}
        />
      )}

      <Select
        label="Moment"
        name="slot"
        defaultValue={meal?.slot ?? freeSlot}
        options={MEAL_SLOTS.map((s) => ({ value: s, label: MEAL_SLOT_LABELS[s] }))}
      />
      <CheckboxGroup
        label="Pour"
        name="childIds"
        options={[{ value: ADULTS_VALUE, label: "Adultes" }, ...kids]}
        defaultValues={defaultEaters(meal, audience, kids)}
      />
      <Field label="Notes (facultatif)" name="notes" maxLength={500} defaultValue={meal?.notes ?? undefined} />
    </ActionForm>
  );
}
