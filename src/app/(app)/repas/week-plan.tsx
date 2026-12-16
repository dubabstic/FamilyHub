"use client";

import { ChevronDown, Plus, X } from "@/components/icons";
import { motion } from "motion/react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { MEAL_STYLE } from "@/components/ui/category-style";
import { IconBadge } from "@/components/ui/event-card";
import { SecondaryButton } from "@/components/ui/form";
import { APPEAR, SPRING } from "@/components/ui/motion-tokens";
import { PressButton } from "@/components/ui/press";
import { CloseContext } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { deleteMealEntryAction } from "@/modules/meals/actions";
import { MEAL_SLOT_LABELS } from "@/modules/meals/labels";
import type { ComposedMeal, Food } from "./food-picker";
import { MealEditor, type Option, type PlannedMeal } from "./meal-editor";

type Day = { day: string; weekday: string; number: string; name: string; isToday: boolean; meals: PlannedMeal[] };

/** Semaine de repas : appuyer sur un jour ouvre sa carte vers le bas pour faire ou modifier le menu. */
export function WeekPlan({
  days,
  canWrite,
  foods,
  composedMeals,
  recipes,
  kids,
  children,
}: {
  days: Day[];
  canWrite: boolean;
  foods: Food[];
  composedMeals: ComposedMeal[];
  recipes: Option[];
  kids: Option[];
  /** Boutons sous la semaine : ils glissent avec les cartes. */
  children: ReactNode;
}) {
  // Un seul jour ouvert à la fois. `mealId` : repas en cours de modification, "new" pour un ajout, null sinon.
  const [open, setOpen] = useState<{ day: string; mealId: string | null } | null>(null);

  return (
    <>
      <ol className="flex flex-col gap-3">
        {days.map((day) => {
          const isOpen = open?.day === day.day;
          const mealId = isOpen ? open.mealId : null;
          const edited = day.meals.find((m) => m.id === mealId);
          const isAdding = isOpen && (mealId === "new" || day.meals.length === 0);
          // Un jour vide s'ouvre directement sur l'ajout.
          const toggleDay = () =>
            setOpen(isOpen ? null : { day: day.day, mealId: day.meals.length === 0 ? "new" : null });
          return (
            <motion.li
              key={day.day}
              layout="position"
              transition={SPRING}
              className={cn(
                "flex flex-col gap-3 rounded-2xl border p-3 shadow-card v2:rounded-3xl v2:p-4",
                day.isToday ? "border-accent/30 bg-accent-soft" : "border-line bg-surface",
              )}
            >
              <div className="flex gap-3">
                <DayButton day={day} isOpen={isOpen} onClick={canWrite ? toggleDay : undefined} />
                {day.meals.length > 0 ? (
                  <ul className="flex min-w-0 flex-1 flex-col gap-2">
                    {day.meals.map((meal) => (
                      <li key={meal.id} className="flex items-center gap-1">
                        {canWrite ? (
                          <PressButton
                            type="button"
                            aria-expanded={mealId === meal.id}
                            onClick={() => setOpen(mealId === meal.id ? null : { day: day.day, mealId: meal.id })}
                            className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <span className="sr-only">Modifier : </span>
                            <MealSummary meal={meal} />
                          </PressButton>
                        ) : (
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <MealSummary meal={meal} linked />
                          </div>
                        )}
                        {canWrite ? (
                          <ActionButton
                            action={deleteMealEntryAction}
                            id={meal.id}
                            label={`Retirer ${meal.label} du planning`}
                            icon={<X size={16} aria-hidden />}
                            iconOnly
                          />
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : canWrite ? (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={toggleDay}
                    className="flex flex-1 items-center gap-1.5 text-left text-meta text-ink-soft"
                  >
                    {isOpen ? (
                      "Nouveau repas"
                    ) : (
                      <>
                        <Plus size={16} aria-hidden /> Choisir un repas
                      </>
                    )}
                  </button>
                ) : (
                  <p className="flex flex-1 items-center text-meta text-ink-faint">Rien de prévu</p>
                )}
              </div>

              {isOpen ? (
                <OpenPanel>
                  <CloseContext value={() => setOpen(null)}>
                    {edited || isAdding ? (
                      <MealEditor
                        key={edited?.id ?? "new"}
                        day={day.day}
                        meal={edited}
                        usedSlots={day.meals.map((m) => m.slot)}
                        foods={foods}
                        otherMeals={composedMeals.filter((m) => m.entryId !== edited?.id)}
                        recipes={recipes}
                        kids={kids}
                      />
                    ) : (
                      <p className="text-meta text-ink-soft">Appuyez sur un repas pour le modifier.</p>
                    )}
                    {!isAdding ? (
                      <SecondaryButton
                        type="button"
                        onClick={() => setOpen({ day: day.day, mealId: "new" })}
                        className="w-full"
                      >
                        <Plus size={18} aria-hidden />
                        Ajouter un autre repas
                      </SecondaryButton>
                    ) : null}
                  </CloseContext>
                </OpenPanel>
              ) : null}
            </motion.li>
          );
        })}
      </ol>
      <motion.div layout="position" transition={SPRING} className="flex flex-col gap-5">
        {children}
      </motion.div>
    </>
  );
}

function DayButton({ day, isOpen, onClick }: { day: Day; isOpen: boolean; onClick?: () => void }) {
  const content = (
    <>
      <span
        className={cn(
          "text-badge font-medium v2:text-eyebrow v2:font-bold v2:tracking-[0.08em] v2:uppercase",
          day.isToday ? "text-accent" : "text-ink-soft",
        )}
      >
        {day.weekday}
      </span>
      <span className="font-heading text-lg font-bold text-ink tabular-nums v2:text-2xl v2:font-extrabold v2:tracking-tight">
        {day.number}
      </span>
    </>
  );
  // V2 : badge jour vertical structuré, séparé du contenu par un filet.
  const className = "flex w-11 shrink-0 flex-col items-center pt-1.5 v2:w-12 v2:border-r v2:border-line v2:pr-3 v2:box-content";
  if (!onClick) return <div className={className}>{content}</div>;
  return (
    <button type="button" aria-expanded={isOpen} aria-label={day.name} onClick={onClick} className={className}>
      {content}
      <ChevronDown
        size={16}
        aria-hidden
        className={cn("text-ink-faint transition-transform duration-200 motion-reduce:transition-none", isOpen && "rotate-180")}
      />
    </button>
  );
}

function MealSummary({ meal, linked = false }: { meal: PlannedMeal; linked?: boolean }) {
  return (
    <>
      <IconBadge icon={MEAL_STYLE.icon} tone={MEAL_STYLE.tone} size="lg" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        {linked && meal.recipeId ? (
          <Link href={`/repas/recettes/${meal.recipeId}`} className="text-h3 font-semibold text-ink hover:text-accent">
            {meal.label}
          </Link>
        ) : (
          <span className="text-h3 font-semibold text-ink">{meal.label}</span>
        )}
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-meta text-ink-soft v2:rounded-full v2:bg-meals-soft v2:px-2 v2:py-0.5 v2:text-badge v2:font-bold v2:tracking-[0.04em] v2:text-meals v2:uppercase">
            {MEAL_SLOT_LABELS[meal.slot]}
          </span>
          {meal.children.map((c) => (
            <span key={c.id} className="rounded-full bg-kids-soft px-2 py-0.5 text-badge font-medium text-kids">
              {c.name}
            </span>
          ))}
        </span>
        {meal.notes ? <span className="text-meta text-ink-soft">{meal.notes}</span> : null}
      </span>
    </>
  );
}

/** Partie basse de la carte ; ramène la carte à l'écran si la fermeture d'un autre jour l'a fait remonter. */
function OpenPanel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = ref.current?.closest("li");
    const list = card?.parentElement;
    if (!card || !list) return;
    // offsetTop ignore l'animation en cours, contrairement à getBoundingClientRect sur la carte.
    const top = list.getBoundingClientRect().top + card.offsetTop - list.offsetTop;
    if (top >= 0) return;
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: top - 12, behavior: isReduced ? "auto" : "smooth" });
  }, []);
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={APPEAR}
      className="flex flex-col gap-4 border-t border-line pt-4"
    >
      {children}
    </motion.div>
  );
}
