import { CheckCircle2, Clock, Play, Plus } from "@/components/icons";
import Link from "next/link";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { AnimatedList } from "@/components/ui/animated-list";
import { Avatar } from "@/components/ui/avatar";
import { buttonStyles, Card, Empty, PageTitle } from "@/components/ui/form";
import { StarIllustration } from "@/components/ui/illustrations";
import { RoundCheck } from "@/components/ui/round-check";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { SheetButton } from "@/components/ui/sheet";
import { cn } from "@/lib/cn";
import { formatRelativeDay, todayIn } from "@/lib/dates";
import { listMembers } from "@/modules/households/service";
import { createTaskAction, setTaskStatusAction } from "@/modules/tasks/actions";
import { TASK_FIELD_LABELS, TASK_PRIORITY_LABELS } from "@/modules/tasks/labels";
import { listDoneTasks, listOpenTasks } from "@/modules/tasks/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { TaskFields } from "./task-fields";

const TABS = [
  { key: "a-faire", label: "À faire", href: "/taches" },
  { key: "en-cours", label: "En cours", href: "/taches?vue=en-cours" },
  { key: "terminees", label: "Terminées", href: "/taches?vue=terminees" },
] as const;

export default async function TasksPage({ searchParams }: PageProps<"/taches">) {
  const ctx = await getHouseholdContext();
  const params = await searchParams;
  const view = TABS.find((t) => t.key === params.vue)?.key ?? "a-faire";
  const [open, done, members] = await Promise.all([
    listOpenTasks(ctx),
    view === "terminees" ? listDoneTasks(ctx) : Promise.resolve([]),
    listMembers(ctx),
  ]);
  const todo = open.filter((t) => t.status === "todo");
  const doing = open.filter((t) => t.status === "in_progress");
  const tasks = view === "a-faire" ? todo : view === "en-cours" ? doing : done;
  const today = todayIn(ctx.timezone);
  const canWrite = can(ctx.role, "content.write");
  const addTaskForm = (
    <ActionForm action={createTaskAction} submitLabel="Ajouter" labels={TASK_FIELD_LABELS} resetOnSuccess>
      <TaskFields members={members.map((m) => ({ value: m.id, label: m.displayName }))} />
    </ActionForm>
  );

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle
        eyebrow={`Foyer ${ctx.householdName}`}
        icon={<CheckCircle2 size={24} aria-hidden />}
        aside={
          canWrite ? (
            <SheetButton
              title="Nouvelle tâche"
              label="Ajouter une tâche"
              trigger={<Plus size={20} aria-hidden />}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
            >
              {addTaskForm}
            </SheetButton>
          ) : null
        }
      >
        Tâches
      </PageTitle>
      {/* V2 : deux chiffres clés avant la liste */}
      <div className="hidden grid-cols-2 gap-3 v2:grid">
        <div className="flex flex-col gap-1.5 rounded-3xl bg-plum p-4 text-on-accent shadow-card">
          <span className="text-eyebrow font-bold tracking-[0.08em] text-on-accent/60 uppercase">À faire</span>
          <span className="font-heading text-4xl leading-none font-extrabold tracking-tight tabular-nums">{todo.length}</span>
        </div>
        <div className="flex flex-col gap-1.5 rounded-3xl border border-line bg-surface p-4 shadow-card">
          <span className="text-eyebrow font-bold tracking-[0.08em] text-ink-faint uppercase">En cours</span>
          <span className="font-heading text-4xl leading-none font-extrabold tracking-tight text-ink tabular-nums">
            {doing.length}
          </span>
        </div>
      </div>
      <SegmentedTabs
        label="Statut des tâches"
        active={view}
        tabs={TABS.map((t) => ({
          ...t,
          count: t.key === "a-faire" ? todo.length : t.key === "en-cours" ? doing.length : undefined,
        }))}
      />

      {tasks.length === 0 ? (
        <Card>
          {view === "terminees" ? (
            <Empty>Aucune tâche terminée pour l&apos;instant.</Empty>
          ) : (
            <Empty illustration={<StarIllustration />}>
              <span className="block font-heading text-h2 font-semibold text-ink">Vous êtes au top !</span>
              {view === "a-faire" ? "Plus rien à faire pour le moment." : "Aucune tâche en cours."}
            </Empty>
          )}
        </Card>
      ) : (
        <Card className="py-1">
          <AnimatedList
            className="divide-y divide-line"
            itemClassName="flex items-center gap-1 bg-surface py-1"
            items={tasks.map((t) => {
              const late = t.dueOn !== null && t.dueOn < today && t.status !== "done";
              const isDone = t.status === "done";
              return {
                key: t.id,
                content: (
                  <>
                  {canWrite ? (
                    <RoundCheck
                      action={setTaskStatusAction}
                      value={`${t.id}:${isDone ? "todo" : "done"}`}
                      checked={isDone}
                      label={isDone ? `Rouvrir « ${t.title} »` : `Marquer « ${t.title} » comme terminée`}
                    />
                  ) : null}
                  <Link href={`/taches/${t.id}`} className="flex min-w-0 flex-1 flex-col gap-1 py-2">
                    <span className={cn("text-h3 font-semibold", isDone ? "text-ink-faint line-through" : "text-ink")}>
                      {t.title}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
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
                      {t.priority !== "normal" && !isDone ? (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-badge font-medium v2:font-bold v2:tracking-[0.06em] v2:uppercase",
                            t.priority === "high" ? "bg-accent-soft text-accent" : "bg-meals-soft text-meals",
                          )}
                        >
                          Priorité {TASK_PRIORITY_LABELS[t.priority].toLowerCase()}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                  {canWrite && t.status === "todo" ? (
                    <ActionButton
                      action={setTaskStatusAction}
                      id={`${t.id}:in_progress`}
                      label={`Commencer « ${t.title} »`}
                      icon={<Play size={15} aria-hidden />}
                      iconOnly
                    />
                  ) : null}
                  {t.assigneeMemberId && t.assigneeName ? (
                    <Avatar id={t.assigneeMemberId} name={t.assigneeName} size="sm" />
                  ) : null}
                  </>
                ),
              };
            })}
          />
        </Card>
      )}

      {canWrite && view !== "terminees" ? (
        <SheetButton
          title="Nouvelle tâche"
          trigger={
            <>
              <Plus size={18} aria-hidden /> Ajouter une tâche
            </>
          }
          className={cn(buttonStyles.primary, "w-full")}
        >
          {addTaskForm}
        </SheetButton>
      ) : null}
    </div>
  );
}
