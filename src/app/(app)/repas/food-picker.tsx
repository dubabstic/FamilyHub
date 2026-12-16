"use client";

import { Lock, LockOpen, Shuffle } from "@/components/icons";
import { useState } from "react";
import { SecondaryButton } from "@/components/ui/form";
import { PressButton } from "@/components/ui/press";
import { cn } from "@/lib/cn";
import { addDaysTo } from "@/lib/dates";
import { FOOD_GROUPS, GROUP_LIMITS, mealLabel } from "@/modules/meals/foods";
import { FOOD_GROUP_LABELS } from "@/modules/meals/labels";
import { type MixFood, suggestMix } from "@/modules/meals/mix";

export type Food = MixFood & { isHidden: boolean };
export type ComposedMeal = { entryId: string; day: string; forAdults: boolean; forBaby: boolean; foodIds: string[] };

/** Nombre de jours pendant lesquels un mélange n'est pas reproposé. */
const MEMORY_DAYS = 14;

/** Choix des aliments d'un repas : sélection, aliments gardés et bouton « Mélanger ». */
export function useMealMix({
  foods,
  meals,
  day,
  initialIds,
}: {
  foods: Food[];
  /** Autres repas déjà composés autour de ces dates. */
  meals: ComposedMeal[];
  day: string;
  initialIds: string[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(initialIds);
  const [lockedIds, setLockedIds] = useState<string[]>([]);
  const [noIdea, setNoIdea] = useState(false);

  const selected = selectedIds.flatMap((id) => foods.find((f) => f.id === id) ?? []);
  // Un aliment masqué reste proposé tant qu'il fait partie du repas.
  const choices = foods.filter((f) => !f.isHidden || initialIds.includes(f.id));
  const nearby = meals.filter((m) => m.day >= addDaysTo(day, -MEMORY_DAYS) && m.day <= addDaysTo(day, MEMORY_DAYS));
  /** « il y a 3 j » si l'aliment a été mangé dans les 2 semaines avant le jour choisi. */
  function lastEaten(foodId: string): string | null {
    const last = nearby
      .filter((m) => m.day <= day && m.foodIds.includes(foodId))
      .map((m) => m.day)
      .sort()
      .at(-1);
    if (!last) return null;
    const ago = Math.round((Date.parse(day) - Date.parse(last)) / 86_400_000);
    return ago === 0 ? "ce jour" : ago === 1 ? "la veille" : `${ago} j avant`;
  }

  function toggle(food: MixFood) {
    setNoIdea(false);
    if (selectedIds.includes(food.id)) {
      setSelectedIds(selectedIds.filter((id) => id !== food.id));
      setLockedIds(lockedIds.filter((id) => id !== food.id));
      return;
    }
    // Au-delà de la limite de la famille, le nouvel aliment remplace le plus ancien.
    const sameGroup = selected.filter((f) => f.group === food.group);
    const replaced = sameGroup.slice(0, Math.max(0, sameGroup.length + 1 - GROUP_LIMITS[food.group])).map((f) => f.id);
    setSelectedIds([...selectedIds.filter((id) => !replaced.includes(id)), food.id]);
    setLockedIds(lockedIds.filter((id) => !replaced.includes(id)));
  }

  function shuffle() {
    const mix = suggestMix({ foods: choices, lockedIds, recentMeals: nearby.map((m) => m.foodIds), currentIds: selectedIds });
    setNoIdea(mix === null);
    if (mix) setSelectedIds(mix);
  }

  function replaceWith(ids: string[]) {
    setSelectedIds(ids);
    setLockedIds([]);
    setNoIdea(false);
  }

  function toggleLock(id: string) {
    setLockedIds(lockedIds.includes(id) ? lockedIds.filter((other) => other !== id) : [...lockedIds, id]);
  }

  return { choices, selected, selectedIds, lockedIds, noIdea, lastEaten, toggle, toggleLock, shuffle, replaceWith };
}

type Mix = ReturnType<typeof useMealMix>;

/** Nom du repas en cours, aliments à garder et bouton « Mélanger ». */
export function MixSummary({ mix }: { mix: Mix }) {
  const { selected, lockedIds, noIdea, toggleLock, shuffle } = mix;
  return (
    <>
      {selected.length === 0 ? (
        <p className="text-sm text-ink-soft">
          Choisissez les aliments ci-dessous, ou laissez l&apos;app proposer un mélange.
        </p>
      ) : (
        <>
          <p aria-live="polite" className="font-heading text-lg font-bold text-ink">
            {mealLabel(selected)}
          </p>
          <div className="flex flex-col gap-2">
            <span className="text-meta text-ink-soft">Appuyez sur un aliment pour le garder quand vous mélangez.</span>
            <div className="flex flex-wrap gap-2">
              {selected.map((food) => {
                const locked = lockedIds.includes(food.id);
                return (
                  <PressButton
                    key={food.id}
                    type="button"
                    aria-pressed={locked}
                    aria-label={`Garder ${food.name}`}
                    onClick={() => toggleLock(food.id)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-meta font-medium transition-colors",
                      locked ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface text-ink-soft",
                    )}
                  >
                    {locked ? <Lock size={14} aria-hidden /> : <LockOpen size={14} aria-hidden />}
                    {food.name}
                  </PressButton>
                );
              })}
            </div>
          </div>
        </>
      )}
      <SecondaryButton type="button" onClick={shuffle} className="w-full">
        <Shuffle size={18} aria-hidden />
        Mélanger
      </SecondaryButton>
      {noIdea ? (
        <p role="status" className="text-meta text-ink-soft">
          Pas d&apos;autre idée avec ces aliments. Gardez-en moins, ou choisissez à la main.
        </p>
      ) : null}
    </>
  );
}

/** Aliments à choisir, famille par famille. */
export function FoodChoices({ mix }: { mix: Mix }) {
  const { choices, selectedIds, lastEaten, toggle } = mix;
  return (
    <>
      {FOOD_GROUPS.map((group) => {
        const inGroup = choices.filter((f) => f.group === group);
        if (inGroup.length === 0) return null;
        return (
          <section key={group} className="flex flex-col gap-2">
            <h2 className="text-h3 font-semibold text-ink">
              {FOOD_GROUP_LABELS[group]}
              <span className="font-sans text-meta font-normal text-ink-soft">
                {" "}
                · {GROUP_LIMITS[group] > 1 ? `${GROUP_LIMITS[group]} maximum` : "1 au choix"}
              </span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {inGroup.map((food) => {
                const active = selectedIds.includes(food.id);
                const eaten = lastEaten(food.id);
                return (
                  <PressButton
                    key={food.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(food)}
                    className={cn(
                      "inline-flex min-h-11 flex-col items-center justify-center rounded-2xl border px-3.5 py-1.5 text-meta font-medium transition-colors",
                      active ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface text-ink hover:bg-muted",
                    )}
                  >
                    {food.name}
                    {eaten ? <span className="text-badge font-normal text-ink-soft">{eaten}</span> : null}
                  </PressButton>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
