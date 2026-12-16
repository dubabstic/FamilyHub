import { ChevronLeft, ChevronRight, Plus, Shuffle, Utensils } from "@/components/icons";
import Link from "next/link";
import { ButtonLink, PageTitle } from "@/components/ui/form";
import { PressLink } from "@/components/ui/press";
import { addDaysTo, formatShortDay, formatWeekday, mondayOf, todayIn } from "@/lib/dates";
import { capitalize } from "@/lib/format";
import { isoDay } from "@/lib/validation";
import { listChildren } from "@/modules/children/service";
import { listComposedMeals, listFoods, listMealPlan, listRecipes } from "@/modules/meals/service";
import { MEAL_SLOTS } from "@/modules/meals/validation";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { MealTabs } from "./tabs";
import { WeekPlan } from "./week-plan";

export default async function MealsPage({ searchParams }: PageProps<"/repas">) {
  const ctx = await getHouseholdContext();
  const params = await searchParams;
  const today = todayIn(ctx.timezone);
  const requested = isoDay.safeParse(params.semaine);
  const monday = mondayOf(requested.success ? requested.data : today);
  const days = Array.from({ length: 7 }, (_, i) => addDaysTo(monday, i));
  const [entries, recipes, kids, foods, composed] = await Promise.all([
    listMealPlan(ctx, monday, 7),
    listRecipes(ctx),
    listChildren(ctx),
    listFoods(ctx),
    listComposedMeals(ctx, addDaysTo(monday, -14), addDaysTo(monday, 20)),
  ]);
  const canWrite = can(ctx.role, "content.write");
  const slotOrder = (slot: string) => MEAL_SLOTS.indexOf(slot as (typeof MEAL_SLOTS)[number]);
  const isThisWeek = days.includes(today);
  const composeHref = isThisWeek ? "/repas/composer" : `/repas/composer?jour=${monday}`;

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle
        eyebrow="Repas de la famille"
        icon={<Utensils size={24} aria-hidden />}
        aside={
          canWrite ? (
            <PressLink
              href={composeHref}
              aria-label="Composer un repas"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
            >
              <Plus size={20} aria-hidden />
            </PressLink>
          ) : (
            // Même hauteur d'en-tête sur les 3 onglets Repas : le titre ne saute pas.
            <span aria-hidden className="h-10 w-10" />
          )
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

      <WeekPlan
        key={monday}
        canWrite={canWrite}
        days={days.map((day) => {
          const [weekday, number] = formatShortDay(day).split(" ");
          return {
            day,
            weekday: capitalize(weekday ?? ""),
            number: number ?? "",
            name: capitalize(formatWeekday(day)),
            isToday: day === today,
            meals: entries
              .filter((e) => e.day === day)
              .sort((x, y) => slotOrder(x.slot) - slotOrder(y.slot))
              .map((e) => ({
                id: e.id,
                slot: e.slot,
                label: e.label ?? "",
                recipeId: e.recipeId,
                notes: e.notes,
                forAdults: e.forAdults,
                children: e.children,
                foodIds: composed.find((m) => m.entryId === e.id)?.foodIds ?? [],
              })),
          };
        })}
        foods={foods.map(({ id, name, group, isHidden }) => ({ id, name, group, isHidden }))}
        composedMeals={composed}
        recipes={recipes.map((r) => ({ value: r.id, label: `${r.isFavorite ? "★ " : ""}${r.name}` }))}
        kids={kids.map((c) => ({ value: c.id, label: c.firstName }))}
      >
        {canWrite ? (
          <ButtonLink href={composeHref} className="w-full">
            <Shuffle size={18} aria-hidden />
            Composer un repas
          </ButtonLink>
        ) : null}

        <ButtonLink href="/repas/recettes" variant="soft" className="w-full">
          Voir mes recettes
        </ButtonLink>
      </WeekPlan>
    </div>
  );
}
