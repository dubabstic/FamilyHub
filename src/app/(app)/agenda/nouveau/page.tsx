import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ui/action-form";
import { Card, PageTitle } from "@/components/ui/form";
import { todayIn } from "@/lib/dates";
import { isoDay } from "@/lib/validation";
import { createEventAction } from "@/modules/calendar/actions";
import { EVENT_FIELD_LABELS } from "@/modules/calendar/labels";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { EventFields } from "../event-fields";
import { memberAndChildOptions } from "../options";

export default async function NewEventPage({ searchParams }: PageProps<"/agenda/nouveau">) {
  const ctx = await getHouseholdContext();
  if (!can(ctx.role, "content.write")) redirect("/agenda");
  const requested = isoDay.safeParse((await searchParams).date);
  const options = await memberAndChildOptions(ctx);
  return (
    <>
      <Link href="/agenda" className="text-sm underline">
        ← Agenda
      </Link>
      <PageTitle>Nouvel événement</PageTitle>
      <Card title="Détails">
        <ActionForm action={createEventAction} submitLabel="Créer l'événement" labels={EVENT_FIELD_LABELS}>
          <EventFields
            defaults={{ startDate: requested.success ? requested.data : todayIn(ctx.timezone) }}
            {...options}
          />
        </ActionForm>
      </Card>
    </>
  );
}
