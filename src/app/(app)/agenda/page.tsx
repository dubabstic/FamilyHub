import { CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import { EVENT_STYLE } from "@/components/ui/category-style";
import { EventCard } from "@/components/ui/event-card";
import { FamilyBar } from "@/components/ui/family-bar";
import { ButtonLink, Card, Empty, PageTitle, SectionTitle } from "@/components/ui/form";
import { HomeIllustration } from "@/components/ui/illustrations";
import { WeekStrip } from "@/components/ui/week-strip";
import { addDaysTo, formatWeekday, mondayOf, todayIn, utcToZoned } from "@/lib/dates";
import { capitalize } from "@/lib/format";
import { isoDay } from "@/lib/validation";
import { EVENT_TYPE_LABELS } from "@/modules/calendar/labels";
import { listEvents } from "@/modules/calendar/service";
import { listChildren } from "@/modules/children/service";
import { listMembers } from "@/modules/households/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";

export default async function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  const ctx = await getHouseholdContext();
  const params = await searchParams;
  const today = todayIn(ctx.timezone);
  const requested = isoDay.safeParse(params.du);
  const selected = requested.success ? requested.data : today;
  const monday = mondayOf(selected);
  const days = Array.from({ length: 7 }, (_, i) => addDaysTo(monday, i));

  const [events, members, kids] = await Promise.all([
    listEvents(ctx, monday, 7),
    listMembers(ctx),
    listChildren(ctx),
  ]);
  const people = [
    ...members.map((m) => ({ id: m.id, name: m.displayName })),
    ...kids.map((k) => ({ id: k.id, name: k.firstName })),
  ];
  const filter = typeof params.membre === "string" && people.some((p) => p.id === params.membre) ? params.membre : null;
  const canWrite = can(ctx.role, "content.write");

  const href = (day: string, member: string | null = filter) =>
    `/agenda?du=${day}${member ? `&membre=${member}` : ""}`;

  // Un événement sur plusieurs jours apparaît chaque jour ; le filtre garde ceux qui concernent la personne.
  const visible = events.filter(
    (e) => !filter || e.assignees.some((a) => a.id === filter) || e.children.some((c) => c.id === filter),
  );
  const occursOn = (e: (typeof events)[number], day: string) => {
    const start = utcToZoned(e.startsAt, ctx.timezone).day;
    const end = e.endsAt ? utcToZoned(e.endsAt, ctx.timezone).day : start;
    return start <= day && day <= end;
  };
  const dayEvents = visible.filter((e) => occursOn(e, selected));
  const marked = days.filter((d) => visible.some((e) => occursOn(e, d)));
  const filterName = people.find((p) => p.id === filter)?.name;

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle
        icon={<CalendarDays size={24} aria-hidden />}
        aside={
          canWrite ? (
            <Link
              href={`/agenda/nouveau?date=${selected}`}
              aria-label="Ajouter un événement"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
            >
              <Plus size={20} aria-hidden />
            </Link>
          ) : null
        }
      >
        Agenda
      </PageTitle>

      <WeekStrip
        days={days}
        activeDay={selected}
        today={today}
        hrefFor={(day) => href(day)}
        previousHref={href(addDaysTo(monday, -7))}
        nextHref={href(addDaysTo(monday, 7))}
        marked={marked}
      />

      {people.length > 1 ? (
        <FamilyBar people={people} activeId={filter} hrefFor={(member) => href(selected, member)} />
      ) : null}

      <section className="flex flex-col gap-3">
        <SectionTitle
          aside={
            selected !== today ? (
              <Link href={href(today)} className="text-meta font-medium text-ink-soft hover:text-ink">
                Aujourd&apos;hui
              </Link>
            ) : null
          }
        >
          {capitalize(formatWeekday(selected))}
          {filterName ? <span className="font-normal text-ink-soft"> · {filterName}</span> : null}
        </SectionTitle>
        {dayEvents.length === 0 ? (
          <Card>
            <Empty illustration={<HomeIllustration className="h-20 w-28" />}>
              {filterName ? `Rien de prévu pour ${filterName} ce jour-là.` : "Rien de prévu ce jour-là."}
            </Empty>
          </Card>
        ) : (
          dayEvents.map((e) => {
            const style = EVENT_STYLE[e.type];
            const start = utcToZoned(e.startsAt, ctx.timezone);
            const end = e.endsAt ? utcToZoned(e.endsAt, ctx.timezone) : null;
            const time = e.allDay
              ? "Journée entière"
              : `${start.day === selected ? start.time : "…"}${end ? ` – ${end.day === selected ? end.time : "…"}` : ""}`;
            return (
              <EventCard
                key={e.id}
                href={`/agenda/${e.id}`}
                icon={style.icon}
                tone={style.tone}
                title={e.title}
                meta={[time, EVENT_TYPE_LABELS[e.type], e.children.length ? `Pour ${e.children.map((c) => c.name).join(", ")}` : null]
                  .filter(Boolean)
                  .join(" · ")}
                location={e.location}
                people={e.assignees}
              />
            );
          })
        )}
      </section>

      {canWrite ? (
        <ButtonLink href={`/agenda/nouveau?date=${selected}`} className="w-full">
          <Plus size={18} aria-hidden />
          Ajouter un événement
        </ButtonLink>
      ) : null}
    </div>
  );
}
