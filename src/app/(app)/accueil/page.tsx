import { ChevronRight, Clock, Plus } from "lucide-react";
import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { AnimatedList } from "@/components/ui/animated-list";
import { Avatar } from "@/components/ui/avatar";
import { EVENT_STYLE, MEAL_STYLE } from "@/components/ui/category-style";
import { ChildcareCard } from "@/components/ui/childcare-card";
import { EventCard } from "@/components/ui/event-card";
import { FamilyBar } from "@/components/ui/family-bar";
import { Card, Empty, SectionTitle } from "@/components/ui/form";
import { HomeIllustration } from "@/components/ui/illustrations";
import { PressLink } from "@/components/ui/press";
import { RoundCheck } from "@/components/ui/round-check";
import { SheetButton } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { formatRelativeDay, formatShortMonth, formatWeekday, todayIn, utcToZoned } from "@/lib/dates";
import { createEventAction } from "@/modules/calendar/actions";
import { EVENT_FIELD_LABELS } from "@/modules/calendar/labels";
import { listEvents } from "@/modules/calendar/service";
import { listRuns } from "@/modules/childcare/service";
import { listChildren } from "@/modules/children/service";
import { listMembers } from "@/modules/households/service";
import { MEAL_SLOT_LABELS } from "@/modules/meals/labels";
import { listMealPlan } from "@/modules/meals/service";
import { setTaskStatusAction } from "@/modules/tasks/actions";
import { listOpenTasks } from "@/modules/tasks/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { EventFields } from "../agenda/event-fields";

const UPCOMING_DAYS = 7;

export default async function HomePage() {
  const ctx = await getHouseholdContext();
  const today = todayIn(ctx.timezone);
  const [events, runs, tasks, members, kids, meals] = await Promise.all([
    listEvents(ctx, today, UPCOMING_DAYS),
    listRuns(ctx, today, 1),
    listOpenTasks(ctx),
    listMembers(ctx),
    listChildren(ctx),
    listMealPlan(ctx, today, 1),
  ]);
  const canWrite = can(ctx.role, "content.write");

  const now = new Date();
  const todayEvents = events.filter((e) => utcToZoned(e.startsAt, ctx.timezone).day <= today);
  // « Aujourd'hui » : les événements du jour encore à venir, sinon les prochains de la semaine.
  const upcoming = events.filter((e) => e.allDay || (e.endsAt ?? e.startsAt) >= now).slice(0, 3);
  const topTasks = tasks.slice(0, 4);
  const lateCount = tasks.filter((t) => t.dueOn && t.dueOn < today).length;
  const firstName = ctx.user.name.split(" ")[0];
  const people = [
    ...members.map((m) => ({ id: m.id, name: m.displayName })),
    ...kids.map((k) => ({ id: k.id, name: k.firstName })),
  ];
  const subtitle =
    lateCount > 0
      ? `${lateCount} tâche${lateCount > 1 ? "s" : ""} en retard à regarder`
      : "Tout est sous contrôle";

  return (
    <>
      {/* En-tête prune : salutation et membres de la famille */}
      <header className="-mx-5 -mt-6 flex flex-col gap-5 rounded-b-3xl bg-plum px-6 pt-8 pb-10 text-on-accent lg:mx-0 lg:mt-0 lg:rounded-3xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-h1 font-bold text-on-accent">Bonjour {firstName}</h1>
            <p className="text-sm text-on-accent/80">{subtitle}</p>
          </div>
          <Avatar id={ctx.memberId} name={ctx.user.name} />
        </div>
        <FamilyBar
          people={people}
          onDark
          addHref={can(ctx.role, "members.invite") ? "/famille" : canWrite ? "/enfants" : undefined}
        />
      </header>

      {/* Résumé du jour, qui chevauche l'en-tête */}
      <PressLink
        href="/agenda"
        className="relative -mt-10 flex items-center lg:mx-6 gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card hover:border-accent/40"
      >
        <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-soft text-accent">
          <span className="text-badge font-semibold uppercase">{formatShortMonth(today)}</span>
          <span className="font-heading text-xl leading-none font-bold">{Number(today.slice(8, 10))}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-h3 font-semibold text-ink first-letter:uppercase">{formatWeekday(today)}</span>
          <span className="text-meta font-medium text-ink-soft">
            {todayEvents.length === 0
              ? "Aucun événement aujourd'hui"
              : `${todayEvents.length} événement${todayEvents.length > 1 ? "s" : ""} aujourd'hui`}
            {" · "}
            {tasks.length === 0 ? "aucune tâche à faire" : `${tasks.length} tâche${tasks.length > 1 ? "s" : ""} à faire`}
          </span>
        </span>
        <ChevronRight size={20} className="shrink-0 text-ink-faint" aria-hidden />
      </PressLink>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <SectionTitle
            aside={
              <Link href="/agenda" className="text-meta font-medium text-ink-soft hover:text-ink">
                Voir l&apos;agenda ›
              </Link>
            }
          >
            À venir
          </SectionTitle>
          <ChildcareCard runs={runs} />
          {upcoming.length === 0 && runs.length === 0 ? (
            <Card>
              <Empty illustration={<HomeIllustration className="h-20 w-28" />}>
                Rien de prévu ces 7 prochains jours.
              </Empty>
            </Card>
          ) : (
            upcoming.map((e) => {
              const start = utcToZoned(e.startsAt, ctx.timezone);
              const style = EVENT_STYLE[e.type];
              const when = e.allDay ? "Journée" : start.time;
              const end = !e.allDay && e.endsAt ? ` – ${utcToZoned(e.endsAt, ctx.timezone).time}` : "";
              return (
                <EventCard
                  key={e.id}
                  href={`/agenda/${e.id}`}
                  icon={style.icon}
                  tone={style.tone}
                  title={e.title}
                  meta={`${start.day === today ? "" : `${formatRelativeDay(start.day, today)} · `}${when}${end}`}
                  location={e.location}
                  people={e.assignees}
                />
              );
            })
          )}
          {meals.length > 0 ? (
            <EventCard
              href="/repas"
              icon={MEAL_STYLE.icon}
              tone={MEAL_STYLE.tone}
              title={meals.map((m) => m.label).join(" · ")}
              meta={`Au menu aujourd'hui · ${meals.map((m) => MEAL_SLOT_LABELS[m.slot]).join(", ")}`}
            />
          ) : null}
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle
            aside={
              <Link href="/taches" className="text-meta font-medium text-ink-soft hover:text-ink">
                Voir tout ›
              </Link>
            }
          >
            À faire {tasks.length > 0 ? <span className="text-ink-faint">({tasks.length})</span> : null}
          </SectionTitle>
          <Card className="py-1">
            {topTasks.length === 0 ? (
              <Empty>Aucune tâche en attente.</Empty>
            ) : (
              <AnimatedList
                className="divide-y divide-line"
                itemClassName="flex items-center gap-1 bg-surface py-1"
                items={topTasks.map((t) => {
                  const late = t.dueOn !== null && t.dueOn < today;
                  return {
                    key: t.id,
                    content: (
                      <>
                      {canWrite ? (
                        <RoundCheck
                          action={setTaskStatusAction}
                          value={`${t.id}:done`}
                          checked={false}
                          label={`Marquer « ${t.title} » comme terminée`}
                        />
                      ) : null}
                      <Link href={`/taches/${t.id}`} className="flex min-w-0 flex-1 flex-col py-2">
                        <span className="truncate text-sm font-medium text-ink">{t.title}</span>
                        {t.dueOn ? (
                          <span
                            className={cn(
                              "flex items-center gap-1 text-meta",
                              late ? "font-medium text-accent" : "text-ink-soft",
                            )}
                          >
                            <Clock size={12} aria-hidden />
                            {late ? "En retard · " : ""}
                            {formatRelativeDay(t.dueOn, today)}
                          </span>
                        ) : null}
                      </Link>
                      {t.assigneeMemberId && t.assigneeName ? (
                        <Avatar id={t.assigneeMemberId} name={t.assigneeName} size="xs" />
                      ) : null}
                      </>
                    ),
                  };
                })}
              />
            )}
          </Card>
        </section>
      </div>

      {canWrite ? (
        <SheetButton
          title="Nouvel événement"
          label="Ajouter un événement"
          trigger={<Plus size={24} aria-hidden />}
          className="fixed right-5 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover lg:right-10 lg:bottom-10"
        >
          <ActionForm action={createEventAction} submitLabel="Créer l'événement" labels={EVENT_FIELD_LABELS}>
            <EventFields
              defaults={{ startDate: today }}
              members={members.map((m) => ({ value: m.id, label: m.displayName }))}
              kids={kids.map((k) => ({ value: k.id, label: k.firstName }))}
            />
          </ActionForm>
        </SheetButton>
      ) : null}
    </>
  );
}
