"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Card, CheckboxGroup, Disclosure, Select } from "@/components/ui/form";
import { composeMealAction } from "@/modules/meals/actions";
import { MEAL_IDEAS, mealLabel } from "@/modules/meals/foods";
import { MEAL_FIELD_LABELS, MEAL_SLOT_LABELS } from "@/modules/meals/labels";
import { ADULTS_VALUE, MEAL_SLOTS } from "@/modules/meals/validation";
import { type ComposedMeal, type Food, FoodChoices, MixSummary, useMealMix } from "../food-picker";

type Option = { value: string; label: string };

export function MealComposer({
  foods,
  meals,
  days,
  defaultDay,
  kids,
}: {
  foods: Food[];
  /** Repas déjà composés autour de ces dates. */
  meals: ComposedMeal[];
  days: Option[];
  defaultDay: string;
  kids: Option[];
}) {
  const [day, setDay] = useState(defaultDay);
  const mix = useMealMix({ foods, meals, day, initialIds: [] });
  const ideas = MEAL_IDEAS.map((names) =>
    names.flatMap((name) => foods.find((f) => f.name === name && !f.isHidden) ?? []),
  ).filter((found, i) => found.length === MEAL_IDEAS[i]!.length);

  return (
    <>
      <Card title="Votre repas">
        <MixSummary mix={mix} />
      </Card>

      <Card>
        <FoodChoices mix={mix} />
      </Card>

      <Card title="Ajouter au planning">
        <ActionForm action={composeMealAction} submitLabel="Ajouter ce repas" labels={MEAL_FIELD_LABELS}>
          {mix.selectedIds.map((id) => (
            <input key={id} type="hidden" name="foodIds" value={id} />
          ))}
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Jour" name="day" value={day} onChange={(e) => setDay(e.target.value)} options={days} />
            <Select
              label="Moment"
              name="slot"
              defaultValue="lunch"
              options={MEAL_SLOTS.map((s) => ({ value: s, label: MEAL_SLOT_LABELS[s] }))}
            />
          </div>
          {/* Composer sert d'abord aux repas de bébé : il est coché d'office (Adultes s'il n'y a pas d'enfant). */}
          <CheckboxGroup
            label="Pour"
            name="childIds"
            options={[{ value: ADULTS_VALUE, label: "Adultes" }, ...kids]}
            defaultValues={kids.length === 0 ? [ADULTS_VALUE] : kids.length === 1 ? [kids[0]!.value] : []}
          />
        </ActionForm>
      </Card>

      {ideas.length > 0 ? (
        <Disclosure summary={`Voir les ${ideas.length} idées toutes prêtes`}>
          <ul className="flex flex-col divide-y divide-line">
            {ideas.map((idea) => (
              <li key={mealLabel(idea)}>
                <button
                  type="button"
                  onClick={() => {
                    mix.replaceWith(idea.map((f) => f.id));
                    (document.getElementById("app-scroll") ?? window).scrollTo({ top: 0 });
                  }}
                  className="min-h-11 w-full py-2 text-left text-sm font-medium text-ink hover:text-accent"
                >
                  {mealLabel(idea)}
                </button>
              </li>
            ))}
          </ul>
        </Disclosure>
      ) : null}
    </>
  );
}
