import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Empty, PageTitle } from "@/components/ui/form";
import { createRecipeAction } from "@/modules/meals/actions";
import { MEAL_FIELD_LABELS } from "@/modules/meals/labels";
import { listRecipes } from "@/modules/meals/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { RecipeFields } from "./recipe-fields";

export default async function RecipesPage() {
  const ctx = await getHouseholdContext();
  const recipes = await listRecipes(ctx);
  return (
    <>
      <Link href="/repas" className="text-sm underline">
        ← Repas de la semaine
      </Link>
      <PageTitle>Recettes</PageTitle>
      <Card title="Nos recettes">
        {recipes.length === 0 ? (
          <Empty>Aucune recette pour l&apos;instant.</Empty>
        ) : (
          <ul className="flex flex-col divide-y divide-neutral-200">
            {recipes.map((r) => (
              <li key={r.id} className="py-2">
                <Link href={`/repas/recettes/${r.id}`} className="flex flex-col">
                  <span className="font-medium underline">
                    {r.isFavorite ? "★ " : ""}
                    {r.name}
                  </span>
                  <span className="text-sm text-neutral-600">
                    {[r.prepMinutes ? `${r.prepMinutes} min` : null, r.servings ? `${r.servings} portions` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {can(ctx.role, "content.write") ? (
        <Card title="Nouvelle recette">
          <ActionForm action={createRecipeAction} submitLabel="Créer la recette" labels={MEAL_FIELD_LABELS}>
            <RecipeFields />
          </ActionForm>
        </Card>
      ) : null}
    </>
  );
}
