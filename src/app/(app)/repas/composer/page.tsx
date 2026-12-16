import { Eye, EyeOff, Utensils } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Disclosure, Empty, Field, PageTitle, RowList, Select } from "@/components/ui/form";
import { addDaysTo, formatWeekday, todayIn } from "@/lib/dates";
import { capitalize } from "@/lib/format";
import { isoDay } from "@/lib/validation";
import { listChildren } from "@/modules/children/service";
import { addFoodAction, setFoodHiddenAction } from "@/modules/meals/actions";
import { FOOD_GROUPS } from "@/modules/meals/foods";
import { FOOD_GROUP_LABELS, MEAL_FIELD_LABELS } from "@/modules/meals/labels";
import { listComposedMeals, listFoods } from "@/modules/meals/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { MealTabs } from "../tabs";
import { MealComposer } from "./meal-composer";

export default async function ComposeMealPage({ searchParams }: PageProps<"/repas/composer">) {
  const ctx = await getHouseholdContext();
  const params = await searchParams;
  const today = todayIn(ctx.timezone);
  const requested = isoDay.safeParse(params.jour);
  const firstDay = requested.success ? requested.data : today;
  const days = Array.from({ length: 14 }, (_, i) => addDaysTo(firstDay, i));
  const [foods, meals, kids] = await Promise.all([
    listFoods(ctx),
    listComposedMeals(ctx, addDaysTo(firstDay, -14), addDaysTo(firstDay, 27)),
    listChildren(ctx),
  ]);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle
        eyebrow="Repas de la famille"
        icon={<Utensils size={24} aria-hidden />}
        // Même hauteur d'en-tête sur les 3 onglets Repas : le titre ne saute pas.
        aside={<span aria-hidden className="h-10 w-10" />}
      >
        Repas
      </PageTitle>
      <MealTabs active="composer" />
      {!can(ctx.role, "content.write") ? (
        <Card>
          <Empty>Votre rôle permet de voir les repas, pas d&apos;en composer.</Empty>
        </Card>
      ) : (
        <>
          <MealComposer
            foods={foods.map(({ id, name, group, isHidden }) => ({ id, name, group, isHidden }))}
            // Pour ne pas répéter les mêmes repas : seulement ceux de la même liste (bébé, ou adultes sans enfant).
            meals={meals.filter((m) => (kids.length > 0 ? m.forBaby : m.forAdults))}
            days={days.map((d) => ({ value: d, label: capitalize(formatWeekday(d)) }))}
            defaultDay={firstDay}
            kids={kids.map((k) => ({ value: k.id, label: k.firstName }))}
          />
          <Disclosure summary="Gérer les aliments">
            <div className="flex flex-col gap-5">
              <ActionForm action={addFoodAction} submitLabel="Ajouter l'aliment" labels={MEAL_FIELD_LABELS} resetOnSuccess>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Nouvel aliment" name="name" maxLength={40} required placeholder="Ex. petits pois" />
                  <Select
                    label="Famille"
                    name="group"
                    options={FOOD_GROUPS.map((g) => ({ value: g, label: FOOD_GROUP_LABELS[g] }))}
                  />
                </div>
              </ActionForm>
              <RowList>
                {foods.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 py-1.5">
                    <span className={f.isHidden ? "text-sm text-ink-faint line-through" : "text-sm text-ink"}>{f.name}</span>
                    <ActionButton
                      action={setFoodHiddenAction}
                      id={`${f.id}:${f.isHidden ? "0" : "1"}`}
                      label={f.isHidden ? "Réafficher" : "Masquer"}
                      icon={f.isHidden ? <Eye size={14} aria-hidden /> : <EyeOff size={14} aria-hidden />}
                    />
                  </li>
                ))}
              </RowList>
            </div>
          </Disclosure>
        </>
      )}
    </div>
  );
}
