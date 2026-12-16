import { ChevronRight, Plus, ShoppingCart } from "@/components/icons";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ui/action-form";
import { IconBadge } from "@/components/ui/event-card";
import { Card, Disclosure, Empty, Field, PageTitle, RowList } from "@/components/ui/form";
import { createListAction } from "@/modules/shopping/actions";
import { listLists } from "@/modules/shopping/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";

export default async function ShoppingListsPage({ searchParams }: PageProps<"/courses">) {
  const ctx = await getHouseholdContext();
  const lists = await listLists(ctx);
  // Une seule liste : on l'ouvre directement (sauf si l'on vient explicitement voir toutes les listes).
  if (lists.length === 1 && (await searchParams).toutes === undefined) redirect(`/courses/${lists[0]!.id}`);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle icon={<ShoppingCart size={24} aria-hidden />}>Courses</PageTitle>
      <Card className="py-1">
        {lists.length === 0 ? (
          <Empty>Aucune liste pour l&apos;instant.</Empty>
        ) : (
          <RowList>
            {lists.map((list) => (
              <li key={list.id}>
                <Link href={`/courses/${list.id}`} className="flex items-center gap-3 py-3">
                  <IconBadge icon={ShoppingCart} tone="meals" />
                  <span className="flex-1 text-h3 font-semibold text-ink">{list.name}</span>
                  <ChevronRight size={18} className="text-ink-faint" aria-hidden />
                </Link>
              </li>
            ))}
          </RowList>
        )}
      </Card>
      {can(ctx.role, "content.write") ? (
        <Disclosure
          open={lists.length === 0}
          summary={
            <>
              <Plus size={18} aria-hidden /> Nouvelle liste
            </>
          }
        >
          <ActionForm action={createListAction} submitLabel="Créer la liste" labels={{ name: "Nom" }}>
            <Field label="Nom" name="name" required maxLength={60} placeholder="Ex. Pharmacie" />
          </ActionForm>
        </Disclosure>
      ) : null}
    </div>
  );
}
