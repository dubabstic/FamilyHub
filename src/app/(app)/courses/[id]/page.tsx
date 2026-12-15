import { Plus, ShoppingCart, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card, DangerRow, Disclosure, Empty, Field, PageTitle, RowList, SectionTitle, Select } from "@/components/ui/form";
import { StarIllustration } from "@/components/ui/illustrations";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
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

export default async function ShoppingListPage({ params, searchParams }: PageProps<"/courses/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  const ctx = await getHouseholdContext();
  const list = await getList(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const canWrite = can(ctx.role, "content.write");
  const total = list.items.length;
  const doneCount = list.items.filter((i) => i.checkedAt).length;
  const monday = mondayOf(todayIn(ctx.timezone));
  const label = (i: (typeof list.items)[number]) =>
    [formatQuantity(i.quantity, i.unit), i.name].filter(Boolean).join(" ");

  return (
    <>
      <AutoRefresh />
      <PageTitle
        icon={<ShoppingCart size={24} aria-hidden />}
        back={{ href: "/courses?toutes", label: "Toutes les listes" }}
        aside={
          canWrite ? (
            <Link
              href={`/courses/${list.id}?ajouter=1#ajouter`}
              aria-label="Ajouter un article"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
            >
              <Plus size={20} aria-hidden />
            </Link>
          ) : null
        }
      >
        {list.name}
      </PageTitle>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-5">
          <Card>
            <div className="flex items-center gap-5">
              <ProgressRing value={total ? doneCount / total : 0} />
              <div className="flex flex-1 flex-col gap-2">
                <p className="font-heading text-xl font-bold text-ink">
                  {doneCount} / {total} <span className="text-sm font-medium text-ink-soft">articles</span>
                </p>
                <ProgressBar value={total ? doneCount / total : 0} />
                <p className="text-meta text-ink-soft">
                  {total === 0 ? "La liste est vide." : doneCount === total ? "Tout est dans le panier !" : `${total - doneCount} à acheter`}
                </p>
              </div>
            </div>
          </Card>

          {total === 0 ? (
            <Card>
              <Empty illustration={<StarIllustration />}>Rien à acheter pour l&apos;instant.</Empty>
            </Card>
          ) : null}

          {SHOPPING_CATEGORIES.map((category) => {
            const items = list.items
              .filter((i) => i.category === category.value)
              .sort((a, b) => Number(Boolean(a.checkedAt)) - Number(Boolean(b.checkedAt)));
            if (items.length === 0) return null;
            return (
              <section key={category.value} className="flex flex-col gap-2">
                <SectionTitle>{category.label}</SectionTitle>
                <Card className="py-1">
                  <RowList>
                    {items.map((i) => (
                      <li key={i.id} className="flex items-center gap-2">
                        {canWrite ? (
                          <ItemCheckbox
                            id={i.id}
                            checked={Boolean(i.checkedAt)}
                            label={label(i)}
                            detail={i.checkedAt && i.checkedByName ? `Pris par ${i.checkedByName}` : undefined}
                          />
                        ) : (
                          <span className="flex min-h-11 flex-1 items-center text-sm text-ink">{label(i)}</span>
                        )}
                        {canWrite ? (
                          <ActionButton
                            action={deleteItemAction}
                            id={i.id}
                            label={`Supprimer ${i.name}`}
                            icon={<X size={16} aria-hidden />}
                            iconOnly
                          />
                        ) : null}
                      </li>
                    ))}
                  </RowList>
                </Card>
              </section>
            );
          })}

          {canWrite && doneCount > 0 ? (
            <div className="flex justify-center">
              <ActionButton
                action={clearCheckedAction}
                id={list.id}
                label="Retirer les articles cochés"
                variant="outline"
              />
            </div>
          ) : null}
        </div>

        {canWrite ? (
          <div className="flex flex-col gap-3">
            <Disclosure
              id="ajouter"
              open={query.ajouter === "1"}
              summary={
                <>
                  <Plus size={18} aria-hidden /> Ajouter un article
                </>
              }
            >
              <ActionForm
                action={addItemAction}
                submitLabel="Ajouter"
                labels={{ name: "Article", quantity: "Quantité", unit: "Unité", category: "Rayon" }}
                resetOnSuccess
              >
                <input type="hidden" name="listId" value={list.id} />
                <Field label="Article" name="name" required maxLength={80} placeholder="Ex. couches taille 4" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Quantité" name="quantity" inputMode="decimal" />
                  <Field label="Unité" name="unit" maxLength={20} />
                </div>
                <Select label="Rayon" name="category" defaultValue="autre" options={SHOPPING_CATEGORIES} />
              </ActionForm>
            </Disclosure>
            <Disclosure
              summary={
                <>
                  <Sparkles size={18} aria-hidden /> Générer depuis les menus
                </>
              }
            >
              <GenerateFromMealsForm listId={list.id} fromDay={monday} toDay={addDaysTo(monday, 6)} />
            </Disclosure>
            <DangerRow label="Supprimer cette liste">
              <ActionButton action={deleteListAction} id={list.id} label="Supprimer" variant="danger" />
            </DangerRow>
          </div>
        ) : null}
      </div>
    </>
  );
}
