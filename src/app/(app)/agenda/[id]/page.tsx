import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, PageTitle } from "@/components/ui/form";
import { utcToZoned } from "@/lib/dates";
import { deleteEventAction, updateEventAction } from "@/modules/calendar/actions";
import { EVENT_FIELD_LABELS } from "@/modules/calendar/labels";
import { getEvent } from "@/modules/calendar/service";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";
import { EventFields } from "../event-fields";
import { memberAndChildOptions } from "../options";

export default async function EventPage({ params }: PageProps<"/agenda/[id]">) {
  const { id } = await params;
  const ctx = await getHouseholdContext();
  const e = await getEvent(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const start = utcToZoned(e.startsAt, ctx.timezone);
  const end = e.endsAt ? utcToZoned(e.endsAt, ctx.timezone) : null;
  const canWrite = can(ctx.role, "content.write");
  const options = await memberAndChildOptions(ctx);

  return (
    <>
      <Link href={`/agenda?du=${start.day}`} className="text-sm underline">
        ← Agenda
      </Link>
      <PageTitle>{e.title}</PageTitle>
      {canWrite ? (
        <Card title="Modifier">
          <ActionForm action={updateEventAction} submitLabel="Enregistrer" labels={EVENT_FIELD_LABELS}>
            <input type="hidden" name="id" value={e.id} />
            <EventFields
              defaults={{
                title: e.title,
                type: e.type,
                allDay: e.allDay,
                startDate: start.day,
                startTime: e.allDay ? "" : start.time,
                endDate: end && end.day !== start.day ? end.day : "",
                endTime: end && !e.allDay ? end.time : "",
                location: e.location ?? "",
                notes: e.notes ?? "",
                assigneeIds: e.assignees.map((a) => a.id),
                childIds: e.children.map((c) => c.id),
              }}
              {...options}
            />
          </ActionForm>
          <div className="flex items-center justify-between gap-3 border-t border-neutral-200 pt-3 text-sm">
            <span>Supprimer cet événement :</span>
            <ActionButton action={deleteEventAction} id={e.id} label="Supprimer" />
          </div>
        </Card>
      ) : null}
    </>
  );
}
