import { Baby, Clock, Star, Users, X } from "@/components/icons";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, DangerRow, Empty, Field, PageTitle, RowList, Select } from "@/components/ui/form";
import { formatQuantity } from "@/lib/format";
import {
  addIngredientAction,
  deleteIngredientAction,
  deleteRecipeAction,
  toggleFavoriteAction,
  updateRecipeAction,
} from "@/modules/meals/actions";
import { MEAL_FIELD_LABELS, MEAL_MOMENT_LABELS } from "@/modules/meals/labels";
import { getRecipe } from "@/modules/meals/service";
import { CATEGORY_LABELS, SHOPPING_CATEGORIES, type ShoppingCategory } from "@/modules/shopping/categories";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";
import { listLists } from "@/modules/shopping/service";
import { RecipeFields } from "../recipe-fields";
import { PortionCalculator } from "./portion-calculator";

export default async function RecipePage({ params }: PageProps<"/repas/recettes/[id]">) {
  const { id } = await params;
  const ctx = await getHouseholdContext();
  const recipe = await getRecipe(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const canWrite = can(ctx.role, "content.write");
  const lists = await listLists(ctx);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle
        back={{ href: "/repas/recettes", label: "Recettes" }}
        aside={
          canWrite ? (
            <ActionButton
              action={toggleFavoriteAction}
              id={`${recipe.id}:${recipe.isFavorite ? 0 : 1}`}
              label={recipe.isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
              icon={<Star size={18} className={recipe.isFavorite ? "fill-meals text-meals" : ""} aria-hidden />}
              iconOnly
              variant="outline"
            />
          ) : null
        }
      >
        {recipe.name}
      </PageTitle>
      {recipe.prepMinutes || recipe.servings || recipe.forBaby || recipe.moment === "snack" || recipe.portionSize ? (
        <div className="flex flex-wrap gap-2">
          {recipe.forBaby ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-kids-soft px-3 py-1.5 text-meta font-medium text-kids">
              <Baby size={14} aria-hidden /> Bébé
            </span>
          ) : null}
          {recipe.moment === "snack" ? (
            <span className="inline-flex items-center rounded-full bg-meals-soft px-3 py-1.5 text-meta font-medium text-meals">
              {MEAL_MOMENT_LABELS.snack}
            </span>
          ) : null}
          {recipe.portionSize ? (
            <span className="inline-flex items-center rounded-full bg-muted px-3 py-1.5 text-meta font-medium text-ink-soft">
              1 portion = {formatQuantity(recipe.portionSize, recipe.portionUnit)}
            </span>
          ) : null}
          {recipe.prepMinutes ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-meals-soft px-3 py-1.5 text-meta font-medium text-meals">
              <Clock size={14} aria-hidden /> {recipe.prepMinutes} min
            </span>
          ) : null}
          {recipe.servings ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-meta font-medium text-ink-soft">
              <Users size={14} aria-hidden /> {recipe.servings} portions
            </span>
          ) : null}
        </div>
      ) : null}

      <Card title="Ingrédients">
        {recipe.ingredients.length === 0 ? (
          <Empty>Aucun ingrédient. Ils serviront à remplir la liste de courses.</Empty>
        ) : (
          <RowList>
            {recipe.ingredients.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-ink">
                    {formatQuantity(i.quantity, i.unit)} {i.name}
                  </span>
                  <span className="text-meta text-ink-soft">{CATEGORY_LABELS[i.category as ShoppingCategory] ?? i.category}</span>
                </span>
                {canWrite ? (
                  <ActionButton
                    action={deleteIngredientAction}
                    id={i.id}
                    label={`Retirer ${i.name}`}
                    icon={<X size={16} aria-hidden />}
                    iconOnly
                  />
                ) : null}
              </li>
            ))}
          </RowList>
        )}
        {canWrite ? (
          <ActionForm
            action={addIngredientAction}
            submitLabel="Ajouter l'ingrédient"
            labels={MEAL_FIELD_LABELS}
            resetOnSuccess
            className="flex flex-col gap-3 border-t border-line pt-4"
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

      {recipe.ingredients.length > 0 ? (
        <PortionCalculator
          recipeId={recipe.id}
          servings={recipe.servings}
          portionSize={recipe.portionSize}
          portionUnit={recipe.portionUnit}
          ingredients={recipe.ingredients.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, unit: i.unit }))}
          lists={lists.map((l) => ({ value: l.id, label: l.name }))}
          canWrite={canWrite}
        />
      ) : null}

      {recipe.instructions ? (
        <Card title="Préparation">
          <p className="text-sm leading-relaxed whitespace-pre-line text-ink">{recipe.instructions}</p>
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
                forBaby: recipe.forBaby,
                moment: recipe.moment,
                portionSize: recipe.portionSize?.toString() ?? "",
                portionUnit: recipe.portionUnit ?? "",
              }}
            />
          </ActionForm>
          <DangerRow label="Supprimer la recette (les repas déjà planifiés restent affichés)">
            <ActionButton action={deleteRecipeAction} id={recipe.id} label="Supprimer" variant="danger" />
          </DangerRow>
        </Card>
      ) : null}
    </div>
  );
}
