import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Empty, Field, PageTitle, TextArea } from "@/components/ui/form";
import { formatAge, formatDay, todayIn } from "@/lib/dates";
import { createChildAction } from "@/modules/children/actions";
import { CHILD_FIELD_LABELS } from "@/modules/children/labels";
import { listChildren } from "@/modules/children/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";


export default async function ChildrenPage() {
  const ctx = await getHouseholdContext();
  const children = await listChildren(ctx);
  const today = new Date(`${todayIn(ctx.timezone)}T12:00:00`);

  return (
    <>
      <PageTitle>Enfants</PageTitle>
      <Card title="Nos enfants">
        {children.length === 0 ? (
          <Empty>Aucun enfant enregistré pour l&apos;instant.</Empty>
        ) : (
          <ul className="flex flex-col divide-y divide-neutral-200">
            {children.map((kid) => (
              <li key={kid.id} className="py-2">
                <Link href={`/enfants/${kid.id}`} className="flex flex-col">
                  <span className="font-medium underline">{kid.firstName}</span>
                  <span className="text-sm text-neutral-600">
                    {formatAge(kid.birthDate, today)} · né·e le {formatDay(kid.birthDate)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {can(ctx.role, "content.write") ? (
        <Card title="Ajouter un enfant">
          <ActionForm action={createChildAction} submitLabel="Ajouter" labels={CHILD_FIELD_LABELS} resetOnSuccess>
            <Field label="Prénom" name="firstName" required maxLength={60} />
            <Field label="Date de naissance" name="birthDate" type="date" required max={todayIn(ctx.timezone)} />
            <TextArea label="Notes générales (facultatif)" name="notes" maxLength={2000} />
          </ActionForm>
        </Card>
      ) : null}
    </>
  );
}
