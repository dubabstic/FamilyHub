import { ChevronLeft, ChevronRight, Plus, Utensils, X } from "lucide-react";
import Link from "next/link";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { MEAL_STYLE } from "@/components/ui/category-style";
import { IconBadge } from "@/components/ui/event-card";
import { ButtonLink, CheckboxGroup, Disclosure, Field, PageTitle, Select } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { addDaysTo, formatShortDay, formatWeekday, mondayOf, todayIn } from "@/lib/dates";
import { capitalize } from "@/lib/format";
import { isoDay } from "@/lib/validation";
import { listChildren } from "@/modules/children/service";
import { deleteMealEntryAction, planMealAction } from "@/modules/meals/actions";
import { MEAL_FIELD_LABELS, MEAL_SLOT_LABELS } from "@/modules/meals/labels";
import { listMealPlan, listRecipes } from "@/modules/meals/service";
import { MEAL_SLOTS } from "@/modules/meals/validation";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { MealTabs } from "./tabs";

export default async function MealsPage({ searchParams }: PageProps<"/repas">) {
  const ctx = await getHouseholdContext();
  const params = await searchParams;
  const today = todayIn(ctx.timezone);
  const requested = isoDay.safeParse(params.semaine);
  const monday = mondayOf(requested.success ? requested.data : today);
  const days = Array.from({ length: 7 }, (_, i) => addDaysTo(monday, i));
  const [entries, recipes, kids] = await Promise.all([
    listMealPlan(ctx, monday, 7),
    listRecipes(ctx),
    listChildren(ctx),
  ]);
  const canWrite = can(ctx.role, "content.write");
  const slotOrder = (slot: string) => MEAL_SLOTS.indexOf(slot as (typeof MEAL_SLOTS)[number]);
  const isThisWeek = days.includes(today);
  const weekQuery = isThisWeek ? "" : `semaine=${monday}&`;

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle
        icon={<Utensils size={24} aria-hidden />}
        aside={
          canWrite ? (
            <Link
              href={`/repas?${weekQuery}planifier=1#planifier`}
              aria-label="Planifier un repas"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
            >
              <Plus size={20} aria-hidden />
            </Link>
          ) : null
        }
      >
        Repas
      </PageTitle>
      <MealTabs active="semaine" />

      <div className="flex items-center justify-between gap-3">
        <Link href={`/repas?semaine=${addDaysTo(monday, -7)}`} aria-label="Semaine précédente" className="rounded-full p-1.5 text-ink-faint hover:bg-muted hover:text-ink">
          <ChevronLeft size={18} aria-hidden />
        </Link>
        <span className="text-meta font-semibold text-ink">
          {isThisWeek ? "Cette semaine" : `Semaine du ${formatWeekday(monday).replace(/^\S+ /, "")}`}
        </span>
        <Link href={`/repas?semaine=${addDaysTo(monday, 7)}`} aria-label="Semaine suivante" className="rounded-full p-1.5 text-ink-faint hover:bg-muted hover:text-ink">
          <ChevronRight size={18} aria-hidden />
        </Link>
      </div>

      <ol className="flex flex-col gap-3">
        {days.map((day) => {
          const dayEntries = entries
            .filter((e) => e.day === day)
            .sort((x, y) => slotOrder(x.slot) - slotOrder(y.slot));
          const [weekday, dayNumber] = formatShortDay(day).split(" ");
          const isToday = day === today;
          return (
            <li
              key={day}
              className={cn(
                "flex gap-3 rounded-2xl border p-3 shadow-card",
                isToday ? "border-accent/30 bg-accent-soft" : "border-line bg-surface",
              )}
            >
              <div className="flex w-11 shrink-0 flex-col items-center pt-1.5">
                <span className={cn("text-badge font-medium", isToday ? "text-accent" : "text-ink-soft")}>
                  {capitalize(weekday ?? "")}
                </span>
                <span className="font-heading text-lg font-bold text-ink">{dayNumber}</span>
              </div>
              {dayEntries.length === 0 ? (
                <p className="flex flex-1 items-center text-meta text-ink-faint">Rien de prévu</p>
              ) : (
                <ul className="flex min-w-0 flex-1 flex-col gap-2">
                  {dayEntries.map((e) => (
                    <li key={e.id} className="flex items-center gap-3">
                      <IconBadge icon={MEAL_STYLE.icon} tone={MEAL_STYLE.tone} size="lg" />
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        {e.recipeId ? (
                          <Link href={`/repas/recettes/${e.recipeId}`} className="text-h3 font-semibold text-ink hover:text-accent">
                            {e.label}
                          </Link>
                        ) : (
                          <span className="text-h3 font-semibold text-ink">{e.label}</span>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-meta text-ink-soft">{MEAL_SLOT_LABELS[e.slot]}</span>
                          {e.children.map((c) => (
                            <span key={c.id} className="rounded-full bg-kids-soft px-2 py-0.5 text-badge font-medium text-kids">
                              {c.name}
                            </span>
                          ))}
                        </div>
                        {e.notes ? <span className="text-meta text-ink-soft">{e.notes}</span> : null}
                      </div>
                      {canWrite ? (
                        <ActionButton
                          action={deleteMealEntryAction}
                          id={e.id}
                          label={`Retirer ${e.label} du planning`}
                          icon={<X size={16} aria-hidden />}
                          iconOnly
                        />
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>

      {canWrite ? (
        <Disclosure
          id="planifier"
          open={params.planifier === "1"}
          summary={
            <>
              <Plus size={18} aria-hidden /> Planifier un repas
            </>
          }
        >
          <ActionForm action={planMealAction} submitLabel="Ajouter au planning" labels={MEAL_FIELD_LABELS} resetOnSuccess>
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Jour"
                name="day"
                defaultValue={isThisWeek ? today : monday}
                options={days.map((d) => ({ value: d, label: capitalize(formatWeekday(d)) }))}
              />
              <Select
                label="Moment"
                name="slot"
                defaultValue="dinner"
                options={MEAL_SLOTS.map((s) => ({ value: s, label: MEAL_SLOT_LABELS[s] }))}
              />
            </div>
            <Select
              label="Recette"
              name="recipeId"
              options={[
                { value: "", label: "Pas de recette (écrire le repas ci-dessous)" },
                ...recipes.map((r) => ({ value: r.id, label: `${r.isFavorite ? "★ " : ""}${r.name}` })),
              ]}
            />
            <Field label="Ou repas en texte libre" name="label" maxLength={120} placeholder="Ex. restes, pique-nique" />
            <Field label="Notes (facultatif)" name="notes" maxLength={500} />
            <CheckboxGroup
              label="Enfants concernés"
              name="childIds"
              options={kids.map((k) => ({ value: k.id, label: k.firstName }))}
            />
          </ActionForm>
        </Disclosure>
      ) : null}

      <ButtonLink href="/repas/recettes" variant="soft" className="w-full">
        Voir mes recettes
      </ButtonLink>
    </div>
  );
}
