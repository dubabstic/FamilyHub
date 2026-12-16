import { ChevronLeft, ChevronRight, RotateCcw } from "@/components/icons";
import Link from "next/link";
import { ActionButton } from "@/components/ui/action-button";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { ButtonLink, Card, Empty, PageTitle } from "@/components/ui/form";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";
import { addDaysTo, formatShortDay, formatWeekday, mondayOf, todayIn } from "@/lib/dates";
import { capitalize } from "@/lib/format";
import { isoDay } from "@/lib/validation";
import { copyPreviousWeekAction } from "@/modules/childcare/actions";
import { RUN_LABELS } from "@/modules/childcare/labels";
import { listRuns } from "@/modules/childcare/service";
import { RUN_KINDS } from "@/modules/childcare/validation";
import { listChildren } from "@/modules/children/service";
import { listMembers } from "@/modules/households/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { RunCell } from "./run-cell";

export default async function ChildcarePage({ searchParams }: PageProps<"/agenda/creche">) {
  const ctx = await getHouseholdContext();
  const params = await searchParams;
  const today = todayIn(ctx.timezone);
  const requested = isoDay.safeParse(params.du);
  // Le week-end, on prépare la semaine qui vient.
  const monday = mondayOf(requested.success ? requested.data : addDaysTo(today, 2));
  const days = Array.from({ length: 5 }, (_, i) => addDaysTo(monday, i));
  const previousMonday = addDaysTo(monday, -7);

  const [runs, members, kids] = await Promise.all([
    listRuns(ctx, previousMonday, 14),
    listMembers(ctx),
    listChildren(ctx),
  ]);
  const canWrite = can(ctx.role, "content.write");
  const people = members.map((m) => ({ id: m.id, name: m.displayName }));
  const kid = kids.find((k) => k.id === params.enfant) ?? kids[0];
  const href = (week: string, childId = kid?.id) => `/agenda/creche?du=${week}${childId ? `&enfant=${childId}` : ""}`;

  const kidRuns = runs.filter((r) => r.childId === kid?.id);
  const isEmptyWeek = !kidRuns.some((r) => r.day >= monday);
  const hasPreviousWeek = kidRuns.some((r) => r.day < monday);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <AutoRefresh />
      <PageTitle back={{ href: "/agenda", label: "Agenda" }}>Semaine de crèche</PageTitle>

      {!kid ? (
        <Card>
          <Empty>Ajoutez d&apos;abord votre enfant pour organiser sa semaine de crèche.</Empty>
          <ButtonLink href="/enfants">Ajouter un enfant</ButtonLink>
        </Card>
      ) : (
        <>
          {kids.length > 1 ? (
            <SegmentedTabs
              label="Enfant"
              active={kid.id}
              tabs={kids.map((k) => ({ key: k.id, label: k.firstName, href: href(monday, k.id) }))}
            />
          ) : null}

          <Card>
            <div className="flex items-center justify-between gap-3">
              <Link href={href(previousMonday)} scroll={false} aria-label="Semaine précédente" className="rounded-full p-2 text-ink-soft hover:bg-muted hover:text-ink">
                <ChevronLeft size={18} aria-hidden />
              </Link>
              <h2 className="text-center text-h2 font-semibold text-ink">
                {days.includes(today) ? "Cette semaine" : `Semaine du ${formatWeekday(monday).replace(/^\S+ /, "")}`}
              </h2>
              <Link href={href(addDaysTo(monday, 7))} scroll={false} aria-label="Semaine suivante" className="rounded-full p-2 text-ink-soft hover:bg-muted hover:text-ink">
                <ChevronRight size={18} aria-hidden />
              </Link>
            </div>

            <div aria-hidden className="grid grid-cols-5 gap-1.5 text-center text-badge font-medium">
              {days.map((day) => (
                <span key={day} className={cn(day === today ? "text-accent" : "text-ink-soft")}>
                  {capitalize(formatShortDay(day))}
                </span>
              ))}
            </div>

            {RUN_KINDS.map((kind) => (
              <section key={kind} className="flex flex-col gap-2">
                <h3 className="text-h3 font-semibold text-ink">
                  {RUN_LABELS[kind]} {kid.firstName}
                </h3>
                <div className="grid grid-cols-5 gap-1.5">
                  {days.map((day) => (
                    <RunCell
                      key={`${kid.id}-${day}`}
                      childId={kid.id}
                      day={day}
                      kind={kind}
                      memberId={kidRuns.find((r) => r.day === day && r.kind === kind)?.memberId ?? null}
                      members={people}
                      label={`${RUN_LABELS[kind]} ${kid.firstName}, ${formatWeekday(day)}`}
                      readOnly={!canWrite}
                    />
                  ))}
                </div>
              </section>
            ))}

            {canWrite ? (
              <p className="text-meta text-ink-soft">
                Appuyez sur une case pour changer de personne. Une case vide veut dire : pas de trajet.
              </p>
            ) : null}
            {canWrite && isEmptyWeek && hasPreviousWeek ? (
              <ActionButton
                action={copyPreviousWeekAction}
                id={`${kid.id}:${monday}`}
                label="Reprendre la semaine précédente"
                variant="soft"
                icon={<RotateCcw size={16} aria-hidden />}
                className="w-full"
              />
            ) : null}
          </Card>

          {people.length < 2 ? (
            <Card>
              <p className="text-sm text-ink-soft">
                Il n&apos;y a qu&apos;une personne dans ce foyer pour l&apos;instant. L&apos;autre parent apparaîtra ici après avoir rejoint la famille.
              </p>
              <ButtonLink href="/famille" variant="soft">
                Voir la famille
              </ButtonLink>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
