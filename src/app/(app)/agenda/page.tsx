import Link from "next/link";
import { Card, Empty, PageTitle } from "@/components/ui/form";
import { addDaysTo, formatWeekday, todayIn, utcToZoned } from "@/lib/dates";
import { isoDay } from "@/lib/validation";
import { EVENT_TYPE_LABELS } from "@/modules/calendar/labels";
import { listEvents } from "@/modules/calendar/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";

const DAYS = 14;

export default async function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  const ctx = await getHouseholdContext();
  const today = todayIn(ctx.timezone);
  const requested = isoDay.safeParse((await searchParams).du);
  const from = requested.success ? requested.data : today;
  const events = await listEvents(ctx, from, DAYS);

  // Regroupe par jour (un événement sur plusieurs jours apparaît chaque jour).
  const days = Array.from({ length: DAYS }, (_, i) => addDaysTo(from, i));
  const byDay = days.map((day) => ({
    day,
    events: events.filter((e) => {
      const start = utcToZoned(e.startsAt, ctx.timezone).day;
      const end = e.endsAt ? utcToZoned(e.endsAt, ctx.timezone).day : start;
      return start <= day && day <= end;
    }),
  }));

  return (
    <>
      <PageTitle
        aside={
          can(ctx.role, "content.write") ? (
            <Link href={`/agenda/nouveau?date=${from}`} className="rounded border border-neutral-800 px-3 py-1 text-sm">
              + Nouvel événement
            </Link>
          ) : null
        }
      >
        Agenda
      </PageTitle>
      <nav className="flex gap-4 text-sm">
        <Link className="underline" href={`/agenda?du=${addDaysTo(from, -DAYS)}`}>
          ← 2 semaines avant
        </Link>
        <Link className="underline" href="/agenda">
          Aujourd&apos;hui
        </Link>
        <Link className="underline" href={`/agenda?du=${addDaysTo(from, DAYS)}`}>
          2 semaines après →
        </Link>
      </nav>
      {events.length === 0 ? <Empty>Aucun événement sur ces deux semaines.</Empty> : null}
      {byDay
        .filter((d) => d.events.length > 0)
        .map(({ day, events: dayEvents }) => (
          <Card key={day} title={`${formatWeekday(day)}${day === today ? " (aujourd'hui)" : ""}`}>
            <ul className="flex flex-col divide-y divide-neutral-200">
              {dayEvents.map((e) => (
                <li key={e.id} className="py-2">
                  <Link href={`/agenda/${e.id}`} className="flex flex-col">
                    <span className="text-sm text-neutral-600">
                      {e.allDay ? "Journée" : utcToZoned(e.startsAt, ctx.timezone).time}
                      {!e.allDay && e.endsAt ? ` – ${utcToZoned(e.endsAt, ctx.timezone).time}` : ""} ·{" "}
                      {EVENT_TYPE_LABELS[e.type]}
                    </span>
                    <span className="font-medium underline">{e.title}</span>
                    <span className="text-sm text-neutral-600">
                      {[
                        e.location,
                        e.assignees.length ? `Responsable : ${e.assignees.map((a) => a.name).join(", ")}` : null,
                        e.children.length ? `Pour : ${e.children.map((c) => c.name).join(", ")}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
    </>
  );
}
