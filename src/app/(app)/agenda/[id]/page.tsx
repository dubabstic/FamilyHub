import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { EVENT_STYLE } from "@/components/ui/category-style";
import { IconBadge } from "@/components/ui/event-card";
import { Card, DangerRow, PageTitle } from "@/components/ui/form";
import { formatWeekday } from "@/lib/dates";
import { utcToZoned } from "@/lib/dates";
import { deleteEventAction, updateEventAction } from "@/modules/calendar/actions";
import { EVENT_FIELD_LABELS, EVENT_TYPE_LABELS } from "@/modules/calendar/labels";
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
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle back={{ href: `/agenda?du=${start.day}`, label: "Agenda" }}>{e.title}</PageTitle>
      <Card>
        <div className="flex items-center gap-3">
          <IconBadge icon={EVENT_STYLE[e.type].icon} tone={EVENT_STYLE[e.type].tone} size="lg" />
          <div className="flex flex-col gap-0.5">
            <span className="text-h3 font-semibold text-ink first-letter:uppercase">{formatWeekday(start.day)}</span>
            <span className="text-meta font-medium text-ink-soft">
              {e.allDay ? "Journée entière" : `${start.time}${end ? ` – ${end.time}` : ""}`} · {EVENT_TYPE_LABELS[e.type]}
              {e.location ? ` · ${e.location}` : ""}
            </span>
          </div>
        </div>
        {e.notes ? <p className="text-sm whitespace-pre-line text-ink">{e.notes}</p> : null}
      </Card>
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
          <DangerRow label="Supprimer cet événement">
            <ActionButton action={deleteEventAction} id={e.id} label="Supprimer" variant="danger" />
          </DangerRow>
        </Card>
      ) : null}
    </div>
  );
}
