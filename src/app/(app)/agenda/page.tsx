import { CalendarDays, Plus, School } from "@/components/icons";
import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { AnimatedList } from "@/components/ui/animated-list";
import { EVENT_STYLE } from "@/components/ui/category-style";
import { ChildcareCard } from "@/components/ui/childcare-card";
import { EventCard } from "@/components/ui/event-card";
import { FamilyBar } from "@/components/ui/family-bar";
import { ButtonLink, buttonStyles, Card, Empty, PageTitle, SectionTitle } from "@/components/ui/form";
import { HomeIllustration } from "@/components/ui/illustrations";
import { MonthGrid } from "@/components/ui/month-grid";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { SheetButton } from "@/components/ui/sheet";
import { WeekStrip } from "@/components/ui/week-strip";
import { cn } from "@/lib/cn";
import { addDaysTo, firstOfMonth, formatWeekday, mondayOf, monthDays, todayIn, utcToZoned } from "@/lib/dates";
import { capitalize } from "@/lib/format";
import { isoDay } from "@/lib/validation";
import { createEventAction } from "@/modules/calendar/actions";
import { EVENT_FIELD_LABELS, EVENT_TYPE_LABELS } from "@/modules/calendar/labels";
import { listEvents } from "@/modules/calendar/service";
import { listRuns } from "@/modules/childcare/service";
import { listChildren } from "@/modules/children/service";
import { listMembers } from "@/modules/households/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { EventFields } from "./event-fields";

export default async function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  const ctx = await getHouseholdContext();
  const params = await searchParams;
  const today = todayIn(ctx.timezone);
  const requested = isoDay.safeParse(params.du);
  const selected = requested.success ? requested.data : today;
  const monday = mondayOf(selected);
  const monthView = params.vue === "mois";
  const days = monthView ? monthDays(selected) : Array.from({ length: 7 }, (_, i) => addDaysTo(monday, i));

  const [events, runs, members, kids] = await Promise.all([
    listEvents(ctx, days[0]!, days.length),
    listRuns(ctx, selected, 1),
    listMembers(ctx),
    listChildren(ctx),
  ]);
  const people = [
    ...members.map((m) => ({ id: m.id, name: m.displayName })),
    ...kids.map((k) => ({ id: k.id, name: k.firstName })),
  ];
  const filter = typeof params.membre === "string" && people.some((p) => p.id === params.membre) ? params.membre : null;
  const canWrite = can(ctx.role, "content.write");

  const href = (day: string, member: string | null = filter, month = monthView) =>
    `/agenda?du=${day}${month ? "&vue=mois" : ""}${member ? `&membre=${member}` : ""}`;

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
  const dayRuns = runs.filter((r) => !filter || r.memberId === filter || r.childId === filter);
  const marked = days.filter((d) => visible.some((e) => occursOn(e, d)));
  const filterName = people.find((p) => p.id === filter)?.name;
  const addEventForm = (
    <ActionForm action={createEventAction} submitLabel="Créer l'événement" labels={EVENT_FIELD_LABELS}>
      <EventFields
        defaults={{ startDate: selected }}
        members={members.map((m) => ({ value: m.id, label: m.displayName }))}
        kids={kids.map((k) => ({ value: k.id, label: k.firstName }))}
      />
    </ActionForm>
  );

  return (
    <div className={cn("flex w-full flex-col gap-5", monthView ? "max-w-5xl" : "max-w-3xl")}>
      <PageTitle
        eyebrow={`Aujourd'hui • ${formatWeekday(today).split(" ")[0]}`}
        icon={<CalendarDays size={24} aria-hidden />}
        aside={
          <div className="flex items-center gap-2">
            <ButtonLink href="/agenda/creche" variant="outline" className="min-h-10 px-4">
              <School size={18} aria-hidden />
              Crèche
            </ButtonLink>
            {canWrite ? (
              <SheetButton
                title="Nouvel événement"
                label="Ajouter un événement"
                trigger={<Plus size={20} aria-hidden />}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
              >
                {addEventForm}
              </SheetButton>
            ) : null}
          </div>
        }
      >
        Agenda
      </PageTitle>

      <SegmentedTabs
        label="Affichage de l'agenda"
        active={monthView ? "mois" : "semaine"}
        tabs={[
          { key: "semaine", label: "Semaine", href: href(selected, filter, false) },
          { key: "mois", label: "Mois", href: href(selected, filter, true) },
        ]}
      />

      {monthView ? (
        <MonthGrid
          days={days}
          month={selected}
          activeDay={selected}
          today={today}
          itemsFor={(day) =>
            visible
              .filter((e) => occursOn(e, day))
              .map((e) => ({ id: e.id, title: e.title, tone: EVENT_STYLE[e.type].tone }))
          }
          hrefFor={(day) => href(day)}
          previousHref={href(firstOfMonth(selected, -1))}
          nextHref={href(firstOfMonth(selected, 1))}
        />
      ) : (
        <WeekStrip
          days={days}
          activeDay={selected}
          today={today}
          hrefFor={(day) => href(day)}
          previousHref={href(addDaysTo(monday, -7))}
          nextHref={href(addDaysTo(monday, 7))}
          marked={marked}
        />
      )}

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
        <AnimatedList
          className="gap-3"
          items={[
            ...(dayRuns.length > 0 ? [{ key: `creche-${selected}`, content: <ChildcareCard runs={dayRuns} /> }] : []),
            ...dayEvents.map((e) => {
              const style = EVENT_STYLE[e.type];
              const start = utcToZoned(e.startsAt, ctx.timezone);
              const end = e.endsAt ? utcToZoned(e.endsAt, ctx.timezone) : null;
              const time = e.allDay
                ? "Journée entière"
                : `${start.day === selected ? start.time : "…"}${end ? ` – ${end.day === selected ? end.time : "…"}` : ""}`;
              return {
                key: e.id,
                content: (
                  <EventCard
                    href={`/agenda/${e.id}`}
                    icon={style.icon}
                    tone={style.tone}
                    title={e.title}
                    meta={[
                      time,
                      EVENT_TYPE_LABELS[e.type],
                      e.children.length ? `Pour ${e.children.map((c) => c.name).join(", ")}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    location={e.location}
                    people={e.assignees}
                  />
                ),
              };
            }),
            ...(dayEvents.length === 0 && dayRuns.length === 0
              ? [
                  {
                    key: "vide",
                    content: (
                      <Card>
                        <Empty illustration={<HomeIllustration className="h-20 w-28" />}>
                          {filterName ? `Rien de prévu pour ${filterName} ce jour-là.` : "Rien de prévu ce jour-là."}
                        </Empty>
                      </Card>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </section>

      {canWrite ? (
        <SheetButton
          title="Nouvel événement"
          trigger={
            <>
              <Plus size={18} aria-hidden />
              Ajouter un événement
            </>
          }
          className={cn(buttonStyles.primary, "w-full")}
        >
          {addEventForm}
        </SheetButton>
      ) : null}
    </div>
  );
}
