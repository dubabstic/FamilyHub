import { CheckCircle2, ChevronRight, Clock, Plus, ShoppingCart } from "@/components/icons";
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
import { V2Only } from "@/components/ui-v2/version-only";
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
import { getList, listLists } from "@/modules/shopping/service";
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
  // V2 : avancement de la première liste de courses (mini-carte « Courses »).
  const firstList = (await listLists(ctx))[0];
  const shopping = firstList ? await getList(ctx, firstList.id) : null;
  const shoppingTotal = shopping?.items.length ?? 0;
  const shoppingDone = shopping?.items.filter((i) => i.checkedAt).length ?? 0;
  const shoppingPercent = shoppingTotal === 0 ? 0 : Math.round((shoppingDone / shoppingTotal) * 100);
  const canWrite = can(ctx.role, "content.write");

  const now = new Date();
  const todayEvents = events.filter((e) => utcToZoned(e.startsAt, ctx.timezone).day <= today);
  // « Aujourd'hui » : les événements du jour encore à venir, sinon les prochains de la semaine.
  const upcoming = events.filter((e) => e.allDay || (e.endsAt ?? e.startsAt) >= now).slice(0, 3);
  const topTasks = tasks.slice(0, 4);
  const lateCount = tasks.filter((t) => t.dueOn && t.dueOn < today).length;
  const firstName = ctx.user.name.split(" ")[0];
  const people = [
    ...members.map((m) => ({ id: m.id, name: m.displayName, badge: m.role === "caregiver" ? "Aidant" : "Parent" })),
    ...kids.map((k) => ({ id: k.id, name: k.firstName, badge: "Enfant" })),
  ];
  const subtitle =
    lateCount > 0
      ? `${lateCount} tâche${lateCount > 1 ? "s" : ""} en retard à regarder`
      : "Tout est sous contrôle";

  return (
    <>
      {/* En-tête prune : salutation et membres de la famille */}
      <header className="relative isolate -mx-5 -mt-6 flex flex-col gap-5 overflow-hidden rounded-b-3xl bg-plum px-6 pt-8 pb-10 text-on-accent lg:mx-0 lg:mt-0 lg:rounded-3xl v2:rounded-b-[2rem] v2:bg-[radial-gradient(120%_90%_at_85%_0%,color-mix(in_srgb,var(--color-plum)_82%,white)_0%,var(--color-plum)_60%)] v2:pb-12 lg:v2:rounded-[2rem]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="hidden text-eyebrow font-bold tracking-[0.08em] text-on-accent/60 uppercase v2:block">
              Foyer {ctx.householdName}
            </span>
            <h1 className="text-h1 font-bold text-on-accent">Bonjour {firstName}</h1>
            <p className="text-sm text-on-accent/80">{subtitle}</p>
          </div>
          <Avatar id={ctx.memberId} name={ctx.user.name} className="v2:h-13 v2:w-13 v2:text-sm" />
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
        className="relative -mt-10 flex items-center lg:mx-6 gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card hover:border-accent/40 v2:gap-5 v2:rounded-3xl v2:p-5"
      >
        {/* V2 : gros chiffre du jour en corail, sans pastille */}
        <span className="hidden shrink-0 flex-col items-center border-r border-line pr-5 v2:flex">
          <span className="text-eyebrow font-bold tracking-[0.08em] text-ink-faint uppercase">{formatShortMonth(today)}</span>
          <span className="font-heading text-display font-extrabold tracking-tight text-accent tabular-nums">
            {Number(today.slice(8, 10))}
          </span>
        </span>
        <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-soft text-accent v2:hidden">
          <span className="text-badge font-semibold uppercase">{formatShortMonth(today)}</span>
          <span className="font-heading text-xl leading-none font-bold">{Number(today.slice(8, 10))}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="hidden text-eyebrow font-bold tracking-[0.08em] text-ink-faint uppercase v2:block">Aujourd&apos;hui</span>
          <span className="text-h3 font-semibold text-ink first-letter:uppercase v2:text-lg v2:font-bold">{formatWeekday(today)}</span>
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

      {/* V2 : mini-cartes « bento » Courses + Tâches */}
      <V2Only>
        <div className="grid grid-cols-2 gap-3 lg:mx-6">
          <PressLink
            href="/courses"
            className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-4 shadow-card hover:border-accent/40"
          >
            <span className="flex items-center justify-between">
              <span className="text-eyebrow font-bold tracking-[0.08em] text-ink-faint uppercase">Courses</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-meals-soft text-meals">
                <ShoppingCart size={16} aria-hidden />
              </span>
            </span>
            <span className="font-heading text-4xl leading-none font-extrabold tracking-tight text-ink tabular-nums">
              {shoppingPercent}
              <span className="text-xl text-ink-faint">%</span>
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-meals" style={{ width: `${shoppingPercent}%` }} />
            </span>
            <span className="text-meta text-ink-soft">
              {shoppingTotal === 0 ? "Liste vide" : `${shoppingDone} sur ${shoppingTotal} dans le panier`}
            </span>
          </PressLink>
          <PressLink
            href="/taches"
            className="flex flex-col gap-3 rounded-3xl bg-plum p-4 text-on-accent shadow-card"
          >
            <span className="flex items-center justify-between">
              <span className="text-eyebrow font-bold tracking-[0.08em] text-on-accent/60 uppercase">Tâches</span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-on-accent/10 text-on-accent">
                <CheckCircle2 size={16} aria-hidden />
              </span>
            </span>
            <span className="font-heading text-4xl leading-none font-extrabold tracking-tight tabular-nums">
              {tasks.length}
            </span>
            <span className="text-meta text-on-accent/70">
              {tasks.length === 0
                ? "Rien à faire"
                : lateCount > 0
                  ? `à faire, dont ${lateCount} en retard`
                  : "à faire"}
            </span>
          </PressLink>
        </div>
      </V2Only>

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
              // Les repas que seul bébé mange sont signalés, ceux des adultes restent tels quels.
              title={meals.map((m) => (m.forAdults ? m.label : `Bébé : ${m.label}`)).join(" · ")}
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
        // Bouton collé en bas de la zone qui défile (sticky), pas à l'écran (fixed) : voir (app)/layout.tsx.
        <div className="pointer-events-none sticky bottom-4 z-20 h-0 lg:bottom-10">
          <SheetButton
            title="Nouvel événement"
            label="Ajouter un événement"
            trigger={<Plus size={24} aria-hidden />}
            className="pointer-events-auto absolute right-0 bottom-0 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
          >
            <ActionForm action={createEventAction} submitLabel="Créer l'événement" labels={EVENT_FIELD_LABELS}>
              <EventFields
                defaults={{ startDate: today }}
                members={members.map((m) => ({ value: m.id, label: m.displayName }))}
                kids={kids.map((k) => ({ value: k.id, label: k.firstName }))}
              />
            </ActionForm>
          </SheetButton>
        </div>
      ) : null}
    </>
  );
}
