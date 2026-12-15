import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card, Empty, Field, PageTitle, Select } from "@/components/ui/form";
import { addDaysTo, mondayOf, todayIn } from "@/lib/dates";
import { formatQuantity } from "@/lib/format";
import { addItemAction, clearCheckedAction, deleteItemAction, deleteListAction } from "@/modules/shopping/actions";
import { SHOPPING_CATEGORIES } from "@/modules/shopping/categories";
import { getList } from "@/modules/shopping/service";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";
import { GenerateFromMealsForm } from "./generate-form";
import { ItemCheckbox } from "./item-row";

export default async function ShoppingListPage({ params }: PageProps<"/courses/[id]">) {
  const { id } = await params;
  const ctx = await getHouseholdContext();
  const list = await getList(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const canWrite = can(ctx.role, "content.write");
  const toBuy = list.items.filter((i) => !i.checkedAt);
  const done = list.items.filter((i) => i.checkedAt);
  const monday = mondayOf(todayIn(ctx.timezone));
  const label = (i: (typeof list.items)[number]) =>
    [formatQuantity(i.quantity, i.unit), i.name].filter(Boolean).join(" ");

  return (
    <>
      <AutoRefresh />
      <Link href="/courses?toutes" className="text-sm underline">
        ← Toutes les listes
      </Link>
      <PageTitle>{list.name}</PageTitle>

      <Card title={`À acheter (${toBuy.length})`}>
        {toBuy.length === 0 ? <Empty>Rien à acheter.</Empty> : null}
        {SHOPPING_CATEGORIES.map((category) => {
          const items = toBuy.filter((i) => i.category === category.value);
          if (items.length === 0) return null;
          return (
            <div key={category.value} className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-neutral-700">{category.label}</h3>
              <ul className="flex flex-col gap-1">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3">
                    {canWrite ? <ItemCheckbox id={i.id} checked={false} label={label(i)} /> : <span>{label(i)}</span>}
                    {canWrite ? <ActionButton action={deleteItemAction} id={i.id} label="Supprimer" /> : null}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </Card>

      {canWrite ? (
        <Card title="Ajouter un article">
          <ActionForm
            action={addItemAction}
            submitLabel="Ajouter"
            labels={{ name: "Article", quantity: "Quantité", unit: "Unité", category: "Rayon" }}
            resetOnSuccess
          >
            <input type="hidden" name="listId" value={list.id} />
            <Field label="Article" name="name" required maxLength={80} placeholder="Ex. couches taille 4" />
            <div className="grid grid-cols-3 gap-3">
              <Field label="Quantité" name="quantity" inputMode="decimal" />
              <Field label="Unité" name="unit" maxLength={20} />
              <Select label="Rayon" name="category" defaultValue="autre" options={SHOPPING_CATEGORIES} />
            </div>
          </ActionForm>
        </Card>
      ) : null}

      {done.length > 0 ? (
        <Card title={`Dans le panier (${done.length})`}>
          <ul className="flex flex-col gap-1">
            {done.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3">
                {canWrite ? <ItemCheckbox id={i.id} checked label={label(i)} /> : <span>{label(i)}</span>}
                <span className="text-xs text-neutral-500">{i.checkedByName ?? ""}</span>
              </li>
            ))}
          </ul>
          {canWrite ? (
            <div className="flex justify-end">
              <ActionButton action={clearCheckedAction} id={list.id} label="Retirer les articles cochés" />
            </div>
          ) : null}
        </Card>
      ) : null}

      {canWrite ? (
        <>
          <Card title="Depuis les menus">
            <GenerateFromMealsForm listId={list.id} fromDay={monday} toDay={addDaysTo(monday, 6)} />
          </Card>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>Supprimer cette liste et ses articles :</span>
            <ActionButton action={deleteListAction} id={list.id} label="Supprimer la liste" />
          </div>
        </>
      ) : null}
    </>
  );
}
