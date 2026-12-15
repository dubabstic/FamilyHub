import Link from "next/link";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, CheckboxGroup, Empty, Field, PageTitle, Select } from "@/components/ui/form";
import { addDaysTo, formatWeekday, mondayOf, todayIn } from "@/lib/dates";
import { isoDay } from "@/lib/validation";
import { listChildren } from "@/modules/children/service";
import { deleteMealEntryAction, planMealAction } from "@/modules/meals/actions";
import { MEAL_FIELD_LABELS, MEAL_SLOT_LABELS } from "@/modules/meals/labels";
import { MEAL_SLOTS } from "@/modules/meals/validation";
import { listMealPlan, listRecipes } from "@/modules/meals/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";

export default async function MealsPage({ searchParams }: PageProps<"/repas">) {
  const ctx = await getHouseholdContext();
  const today = todayIn(ctx.timezone);
  const requested = isoDay.safeParse((await searchParams).semaine);
  const monday = mondayOf(requested.success ? requested.data : today);
  const days = Array.from({ length: 7 }, (_, i) => addDaysTo(monday, i));
  const [entries, recipes, kids] = await Promise.all([
    listMealPlan(ctx, monday, 7),
    listRecipes(ctx),
    listChildren(ctx),
  ]);
  const canWrite = can(ctx.role, "content.write");
  const slotOrder = (slot: string) => MEAL_SLOTS.indexOf(slot as (typeof MEAL_SLOTS)[number]);

  return (
    <>
      <PageTitle
        aside={
          <Link href="/repas/recettes" className="rounded border border-neutral-800 px-3 py-1 text-sm">
            Recettes
          </Link>
        }
      >
        Repas de la semaine
      </PageTitle>
      <nav className="flex gap-4 text-sm">
        <Link className="underline" href={`/repas?semaine=${addDaysTo(monday, -7)}`}>
          ← Semaine précédente
        </Link>
        <Link className="underline" href="/repas">
          Cette semaine
        </Link>
        <Link className="underline" href={`/repas?semaine=${addDaysTo(monday, 7)}`}>
          Semaine suivante →
        </Link>
      </nav>

      {days.map((day) => {
        const dayEntries = entries
          .filter((e) => e.day === day)
          .sort((x, y) => slotOrder(x.slot) - slotOrder(y.slot));
        return (
          <Card key={day} title={`${formatWeekday(day)}${day === today ? " (aujourd'hui)" : ""}`}>
            {dayEntries.length === 0 ? (
              <Empty>Rien de prévu.</Empty>
            ) : (
              <ul className="flex flex-col divide-y divide-neutral-200">
                {dayEntries.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-3 py-2">
                    <div className="flex flex-col">
                      <span className="text-sm text-neutral-600">{MEAL_SLOT_LABELS[e.slot]}</span>
                      {e.recipeId ? (
                        <Link href={`/repas/recettes/${e.recipeId}`} className="font-medium underline">
                          {e.label}
                        </Link>
                      ) : (
                        <span className="font-medium">{e.label}</span>
                      )}
                      <span className="text-sm text-neutral-600">
                        {[e.children.length ? `Pour : ${e.children.map((c) => c.name).join(", ")}` : null, e.notes]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    {canWrite ? <ActionButton action={deleteMealEntryAction} id={e.id} label="Retirer" /> : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}

      {canWrite ? (
        <Card title="Planifier un repas">
          <ActionForm action={planMealAction} submitLabel="Ajouter au planning" labels={MEAL_FIELD_LABELS} resetOnSuccess>
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Jour"
                name="day"
                defaultValue={days.includes(today) ? today : monday}
                options={days.map((d) => ({ value: d, label: formatWeekday(d) }))}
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
                { value: "", label: "— Pas de recette (écrire le repas ci-dessous) —" },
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
        </Card>
      ) : null}
    </>
  );
}
