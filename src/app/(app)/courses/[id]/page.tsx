import { ChevronRight, ShoppingCart, Sparkles } from "@/components/icons";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { AnimatedList } from "@/components/ui/animated-list";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Card, DangerRow, Disclosure, Empty, PageTitle } from "@/components/ui/form";
import { StarIllustration } from "@/components/ui/illustrations";
import { ProgressBar } from "@/components/ui/progress";
import { addDaysTo, mondayOf, todayIn } from "@/lib/dates";
import { formatQuantity } from "@/lib/format";
import { clearCheckedAction, deleteListAction } from "@/modules/shopping/actions";
import { SHOPPING_CATEGORIES } from "@/modules/shopping/categories";
import { getList } from "@/modules/shopping/service";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";
import { GenerateFromMealsForm } from "./generate-form";
import { AddItemForm } from "./add-item-form";
import { ItemRow } from "./item-actions";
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
  const quantity = (i: (typeof list.items)[number]) => formatQuantity(i.quantity, i.unit);
  /** Texte modifiable : « 2 oignons », « 500 g farine ». */
  const editText = (i: (typeof list.items)[number]) => [quantity(i), i.name].filter(Boolean).join(" ");
  const toBuy = list.items.filter((i) => !i.checkedAt);
  const taken = list.items.filter((i) => i.checkedAt);

  const row = (i: (typeof list.items)[number]) => {
    const checkbox = canWrite ? (
      <ItemCheckbox
        id={i.id}
        checked={Boolean(i.checkedAt)}
        quantity={quantity(i)}
        name={i.name}
        detail={i.checkedAt && i.checkedByName ? `Pris par ${i.checkedByName}` : undefined}
      />
    ) : (
      <span className="flex min-h-10 flex-1 items-center truncate pl-3 text-sm text-ink">
        {quantity(i) ? <span className="font-semibold tabular-nums">{quantity(i)}&nbsp;</span> : null}
        {i.name}
      </span>
    );
    return {
      key: i.id,
      content: canWrite ? (
        <ItemRow id={i.id} text={editText(i)} name={i.name} category={i.category}>
          {checkbox}
        </ItemRow>
      ) : (
        checkbox
      ),
    };
  };

  return (
    <>
      <AutoRefresh />
      <PageTitle icon={<ShoppingCart size={24} aria-hidden />} back={{ href: "/courses?toutes", label: "Toutes les listes" }}>
        {list.name}
      </PageTitle>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-3">
          {canWrite ? <AddItemForm listId={list.id} /> : null}

          {total > 0 ? (
            <div className="flex items-center gap-3 px-1">
              <div className="flex-1">
                <ProgressBar value={doneCount / total} />
              </div>
              <p className="shrink-0 text-meta text-ink-soft tabular-nums">
                {doneCount === total ? "Tout est pris !" : `${total - doneCount} à acheter`} · {doneCount}/{total}
              </p>
            </div>
          ) : (
            <Card>
              <Empty illustration={<StarIllustration />}>Rien à acheter pour l&apos;instant.</Empty>
            </Card>
          )}

          {toBuy.length > 0 ? (
            <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
              {SHOPPING_CATEGORIES.map((category) => {
                const items = toBuy.filter((i) => i.category === category.value);
                if (items.length === 0) return null;
                return (
                  <section key={category.value}>
                    <h2 className="bg-muted/60 px-3 py-1 text-eyebrow font-bold tracking-[0.08em] text-ink-soft uppercase">
                      {category.label} <span className="font-medium tabular-nums">· {items.length}</span>
                    </h2>
                    <AnimatedList className="divide-y divide-line border-t border-line" itemClassName="bg-surface" items={items.map(row)} />
                  </section>
                );
              })}
            </div>
          ) : null}

          {taken.length > 0 ? (
            <details className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-card [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold text-ink-soft">
                <ChevronRight size={16} aria-hidden className="transition-transform group-open:rotate-90" />
                Déjà pris <span className="tabular-nums">({taken.length})</span>
              </summary>
              <AnimatedList className="divide-y divide-line border-t border-line" itemClassName="bg-surface" items={taken.map(row)} />
              {canWrite ? (
                <div className="flex justify-center border-t border-line p-2">
                  <ActionButton action={clearCheckedAction} id={list.id} label="Retirer les articles pris" variant="ghost" />
                </div>
              ) : null}
            </details>
          ) : null}
        </div>

        {canWrite ? (
          <div className="flex flex-col gap-3">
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
