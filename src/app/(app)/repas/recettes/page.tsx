import { ChevronRight, Clock, Plus, Star, Utensils } from "@/components/icons";
import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { MEAL_STYLE } from "@/components/ui/category-style";
import { IconBadge } from "@/components/ui/event-card";
import { Card, Disclosure, Empty, PageTitle, RowList } from "@/components/ui/form";
import { PressLink } from "@/components/ui/press";
import { createRecipeAction } from "@/modules/meals/actions";
import { MEAL_FIELD_LABELS } from "@/modules/meals/labels";
import { listRecipes } from "@/modules/meals/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { MealTabs } from "../tabs";
import { RecipeFields } from "./recipe-fields";

export default async function RecipesPage({ searchParams }: PageProps<"/repas/recettes">) {
  const ctx = await getHouseholdContext();
  const recipes = await listRecipes(ctx);
  const canWrite = can(ctx.role, "content.write");
  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle
        eyebrow="Repas de la famille"
        icon={<Utensils size={24} aria-hidden />}
        aside={
          canWrite ? (
            <PressLink
              href="/repas/recettes?nouvelle=1#nouvelle"
              aria-label="Nouvelle recette"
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
      <MealTabs active="recettes" />
      <Card className="py-1">
        {recipes.length === 0 ? (
          <Empty>Aucune recette pour l&apos;instant.</Empty>
        ) : (
          <RowList>
            {recipes.map((r) => (
              <li key={r.id}>
                <Link href={`/repas/recettes/${r.id}`} className="flex items-center gap-3 py-3">
                  <IconBadge icon={MEAL_STYLE.icon} tone={MEAL_STYLE.tone} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-center gap-1.5 text-h3 font-semibold text-ink">
                      <span className="truncate">{r.name}</span>
                      {r.isFavorite ? <Star size={14} className="shrink-0 fill-meals text-meals" aria-label="Favorite" /> : null}
                    </span>
                    <span className="flex items-center gap-1 text-meta text-ink-soft">
                      {r.prepMinutes ? (
                        <>
                          <Clock size={12} aria-hidden /> {r.prepMinutes} min
                        </>
                      ) : null}
                      {r.prepMinutes && r.servings ? " · " : null}
                      {r.servings ? `${r.servings} portions` : null}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-ink-faint" aria-hidden />
                </Link>
              </li>
            ))}
          </RowList>
        )}
      </Card>
      {canWrite ? (
        <Disclosure
          id="nouvelle"
          open={(await searchParams).nouvelle === "1"}
          summary={
            <>
              <Plus size={18} aria-hidden /> Nouvelle recette
            </>
          }
        >
          <ActionForm action={createRecipeAction} submitLabel="Créer la recette" labels={MEAL_FIELD_LABELS}>
            <RecipeFields />
          </ActionForm>
        </Disclosure>
      ) : null}
    </div>
  );
}
