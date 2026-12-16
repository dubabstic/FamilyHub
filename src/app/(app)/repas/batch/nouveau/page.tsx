import { redirect } from "next/navigation";
import { PageTitle } from "@/components/ui/form";
import { todayIn } from "@/lib/dates";
import { listChildren } from "@/modules/children/service";
import { listRecipesWithIngredients } from "@/modules/meals/service";
import { listLists } from "@/modules/shopping/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { BatchTips } from "../tips";
import { SessionForm } from "./session-form";

export default async function NewBatchPage({ searchParams }: PageProps<"/repas/batch/nouveau">) {
  const ctx = await getHouseholdContext();
  if (!can(ctx.role, "content.write")) redirect("/repas/batch");
  const params = await searchParams;
  const [recipes, kids, lists] = await Promise.all([listRecipesWithIngredients(ctx), listChildren(ctx), listLists(ctx)]);
  const requested = typeof params.recette === "string" ? params.recette : "";
  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle back={{ href: "/repas/batch", label: "Batch" }}>Nouvelle session</PageTitle>
      <SessionForm
        today={todayIn(ctx.timezone)}
        initialRecipeId={recipes.some((r) => r.id === requested) ? requested : ""}
        recipes={recipes.map((r) => ({
          id: r.id,
          name: r.name,
          forBaby: r.forBaby,
          moment: r.moment,
          servings: r.servings,
          portionSize: r.portionSize,
          portionUnit: r.portionUnit,
          ingredients: r.ingredients.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, unit: i.unit })),
        }))}
        kids={kids.map((k) => ({ value: k.id, label: k.firstName }))}
        lists={lists.map((l) => ({ value: l.id, label: l.name }))}
      />
      <BatchTips open />
    </div>
  );
}
