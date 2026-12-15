import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Field, PageTitle } from "@/components/ui/form";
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
    <>
      <PageTitle>Listes de courses</PageTitle>
      <Card title="Nos listes">
        <ul className="flex flex-col divide-y divide-neutral-200">
          {lists.map((list) => (
            <li key={list.id} className="py-2">
              <Link href={`/courses/${list.id}`} className="font-medium underline">
                {list.name}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      {can(ctx.role, "content.write") ? (
        <Card title="Nouvelle liste">
          <ActionForm action={createListAction} submitLabel="Créer la liste" labels={{ name: "Nom" }}>
            <Field label="Nom" name="name" required maxLength={60} placeholder="Ex. Pharmacie" />
          </ActionForm>
        </Card>
      ) : null}
    </>
  );
}
