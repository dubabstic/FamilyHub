import { Plus, ShoppingCart, Sparkles, X } from "@/components/icons";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { AnimatedList } from "@/components/ui/animated-list";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { buttonStyles, Card, DangerRow, Disclosure, Empty, Field, PageTitle, SectionTitle, Select } from "@/components/ui/form";
import { StarIllustration } from "@/components/ui/illustrations";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { SheetButton } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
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
  const total = list.items.length;
  const doneCount = list.items.filter((i) => i.checkedAt).length;
  const monday = mondayOf(todayIn(ctx.timezone));
  const label = (i: (typeof list.items)[number]) =>
    [formatQuantity(i.quantity, i.unit), i.name].filter(Boolean).join(" ");

  const addItemForm = (
    <ActionForm
      action={addItemAction}
      submitLabel="Ajouter"
      labels={{ name: "Article", quantity: "Quantité", unit: "Unité", category: "Rayon" }}
      resetOnSuccess
      addedMessage="Ajouté à la liste. Vous pouvez saisir le suivant."
    >
      <input type="hidden" name="listId" value={list.id} />
      <Field label="Article" name="name" required maxLength={80} placeholder="Ex. couches taille 4" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantité" name="quantity" inputMode="decimal" />
        <Field label="Unité" name="unit" maxLength={20} />
      </div>
      <Select label="Rayon" name="category" defaultValue="autre" options={SHOPPING_CATEGORIES} />
    </ActionForm>
  );

  return (
    <>
      <AutoRefresh />
      <PageTitle
        icon={<ShoppingCart size={24} aria-hidden />}
        back={{ href: "/courses?toutes", label: "Toutes les listes" }}
        aside={
          canWrite ? (
            <SheetButton
              title="Ajouter un article"
              label="Ajouter un article"
              trigger={<Plus size={20} aria-hidden />}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
            >
              {addItemForm}
            </SheetButton>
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
                <p className="font-heading text-xl font-bold text-ink tabular-nums v2:text-[1.75rem] v2:font-extrabold v2:tracking-tight">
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
                <SectionTitle eyebrowInV2>{category.label}</SectionTitle>
                <Card className="py-1">
                  <AnimatedList
                    className="divide-y divide-line"
                    itemClassName="flex items-center gap-2 bg-surface"
                    items={items.map((i) => ({
                      key: i.id,
                      content: (
                        <>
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
                        </>
                      ),
                    }))}
                  />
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
            <SheetButton
              title="Ajouter un article"
              trigger={
                <>
                  <Plus size={18} aria-hidden /> Ajouter un article
                </>
              }
              className={cn(buttonStyles.primary, "w-full")}
            >
              {addItemForm}
            </SheetButton>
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
