import Link from "next/link";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Empty, PageTitle } from "@/components/ui/form";
import { formatDay, todayIn } from "@/lib/dates";
import { listMembers } from "@/modules/households/service";
import { createTaskAction, setTaskStatusAction } from "@/modules/tasks/actions";
import { TASK_FIELD_LABELS, TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from "@/modules/tasks/labels";
import { listDoneTasks, listOpenTasks } from "@/modules/tasks/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { TaskFields } from "./task-fields";

export default async function TasksPage({ searchParams }: PageProps<"/taches">) {
  const ctx = await getHouseholdContext();
  const showDone = (await searchParams).vue === "terminees";
  const [tasks, members] = await Promise.all([
    showDone ? listDoneTasks(ctx) : listOpenTasks(ctx),
    listMembers(ctx),
  ]);
  const today = todayIn(ctx.timezone);
  const canWrite = can(ctx.role, "content.write");

  return (
    <>
      <PageTitle>Tâches</PageTitle>
      <nav className="flex gap-4 text-sm">
        <Link className={showDone ? "underline" : "font-semibold"} href="/taches">
          À faire
        </Link>
        <Link className={showDone ? "font-semibold" : "underline"} href="/taches?vue=terminees">
          Terminées
        </Link>
      </nav>
      <Card title={showDone ? "Terminées" : "À faire et en cours"}>
        {tasks.length === 0 ? (
          <Empty>{showDone ? "Aucune tâche terminée." : "Rien à faire pour l'instant."}</Empty>
        ) : (
          <ul className="flex flex-col divide-y divide-neutral-200">
            {tasks.map((t) => {
              const late = t.dueOn && t.dueOn < today && t.status !== "done";
              return (
                <li key={t.id} className="flex items-start justify-between gap-3 py-2">
                  <Link href={`/taches/${t.id}`} className="flex flex-col">
                    <span className="font-medium underline">{t.title}</span>
                    <span className="text-sm text-neutral-600">
                      {[
                        TASK_STATUS_LABELS[t.status],
                        t.priority !== "normal" ? `Priorité ${TASK_PRIORITY_LABELS[t.priority].toLowerCase()}` : null,
                        t.dueOn ? `${late ? "En retard : " : "Pour le "}${formatDay(t.dueOn)}` : null,
                        t.assigneeName,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                  {canWrite ? (
                    <div className="flex gap-2">
                      {t.status === "todo" ? (
                        <ActionButton action={setTaskStatusAction} id={`${t.id}:in_progress`} label="Commencer" />
                      ) : null}
                      {t.status !== "done" ? (
                        <ActionButton action={setTaskStatusAction} id={`${t.id}:done`} label="Terminer" />
                      ) : (
                        <ActionButton action={setTaskStatusAction} id={`${t.id}:todo`} label="Rouvrir" />
                      )}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      {canWrite && !showDone ? (
        <Card title="Nouvelle tâche">
          <ActionForm action={createTaskAction} submitLabel="Ajouter" labels={TASK_FIELD_LABELS} resetOnSuccess>
            <TaskFields members={members.map((m) => ({ value: m.id, label: m.displayName }))} />
          </ActionForm>
        </Card>
      ) : null}
    </>
  );
}
