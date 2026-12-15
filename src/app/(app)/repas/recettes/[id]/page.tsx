import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Empty, Field, PageTitle, Select } from "@/components/ui/form";
import { formatQuantity } from "@/lib/format";
import {
  addIngredientAction,
  deleteIngredientAction,
  deleteRecipeAction,
  toggleFavoriteAction,
  updateRecipeAction,
} from "@/modules/meals/actions";
import { MEAL_FIELD_LABELS } from "@/modules/meals/labels";
import { getRecipe } from "@/modules/meals/service";
import { CATEGORY_LABELS, SHOPPING_CATEGORIES, type ShoppingCategory } from "@/modules/shopping/categories";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";
import { RecipeFields } from "../recipe-fields";

export default async function RecipePage({ params }: PageProps<"/repas/recettes/[id]">) {
  const { id } = await params;
  const ctx = await getHouseholdContext();
  const recipe = await getRecipe(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const canWrite = can(ctx.role, "content.write");

  return (
    <>
      <Link href="/repas/recettes" className="text-sm underline">
        ← Recettes
      </Link>
      <PageTitle
        aside={
          canWrite ? (
            <ActionButton
              action={toggleFavoriteAction}
              id={`${recipe.id}:${recipe.isFavorite ? 0 : 1}`}
              label={recipe.isFavorite ? "★ Retirer des favoris" : "☆ Ajouter aux favoris"}
            />
          ) : null
        }
      >
        {recipe.name}
      </PageTitle>
      <p className="text-sm text-neutral-700">
        {[recipe.prepMinutes ? `${recipe.prepMinutes} min` : null, recipe.servings ? `${recipe.servings} portions` : null]
          .filter(Boolean)
          .join(" · ")}
      </p>

      <Card title="Ingrédients">
        {recipe.ingredients.length === 0 ? (
          <Empty>Aucun ingrédient. Ils serviront à remplir la liste de courses.</Empty>
        ) : (
          <ul className="flex flex-col divide-y divide-neutral-200">
            {recipe.ingredients.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {formatQuantity(i.quantity, i.unit)} {i.name}
                  <span className="text-sm text-neutral-600"> · {CATEGORY_LABELS[i.category as ShoppingCategory] ?? i.category}</span>
                </span>
                {canWrite ? <ActionButton action={deleteIngredientAction} id={i.id} label="Retirer" /> : null}
              </li>
            ))}
          </ul>
        )}
        {canWrite ? (
          <ActionForm
            action={addIngredientAction}
            submitLabel="Ajouter l'ingrédient"
            labels={MEAL_FIELD_LABELS}
            resetOnSuccess
            className="flex flex-col gap-3 border-t border-neutral-200 pt-3"
          >
            <input type="hidden" name="recipeId" value={recipe.id} />
            <Field label="Ingrédient" name="name" required maxLength={80} placeholder="Ex. farine" />
            <div className="grid grid-cols-3 gap-3">
              <Field label="Quantité" name="quantity" inputMode="decimal" placeholder="250" />
              <Field label="Unité" name="unit" maxLength={20} placeholder="g" />
              <Select label="Rayon" name="category" defaultValue="autre" options={SHOPPING_CATEGORIES} />
            </div>
          </ActionForm>
        ) : null}
      </Card>

      {recipe.instructions ? (
        <Card title="Préparation">
          <p className="whitespace-pre-line">{recipe.instructions}</p>
        </Card>
      ) : null}

      {canWrite ? (
        <Card title="Modifier la recette">
          <ActionForm action={updateRecipeAction} submitLabel="Enregistrer" labels={MEAL_FIELD_LABELS}>
            <input type="hidden" name="id" value={recipe.id} />
            <RecipeFields
              defaults={{
                name: recipe.name,
                instructions: recipe.instructions ?? "",
                prepMinutes: recipe.prepMinutes?.toString() ?? "",
                servings: recipe.servings?.toString() ?? "",
                isFavorite: recipe.isFavorite,
              }}
            />
          </ActionForm>
          <div className="flex items-center justify-between gap-3 border-t border-neutral-200 pt-3 text-sm">
            <span>Supprimer la recette (les repas déjà planifiés restent affichés) :</span>
            <ActionButton action={deleteRecipeAction} id={recipe.id} label="Supprimer" />
          </div>
        </Card>
      ) : null}
    </>
  );
}
