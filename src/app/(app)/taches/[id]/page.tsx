import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, DangerRow, PageTitle } from "@/components/ui/form";
import { listMembers } from "@/modules/households/service";
import { deleteTaskAction, updateTaskAction } from "@/modules/tasks/actions";
import { TASK_FIELD_LABELS, TASK_STATUS_LABELS } from "@/modules/tasks/labels";
import { getTask } from "@/modules/tasks/service";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";
import { TaskFields } from "../task-fields";

export default async function TaskPage({ params }: PageProps<"/taches/[id]">) {
  const { id } = await params;
  const ctx = await getHouseholdContext();
  const t = await getTask(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const members = await listMembers(ctx);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle back={{ href: "/taches", label: "Tâches" }}>{t.title}</PageTitle>
      <Card>
        <span className="self-start rounded-full bg-muted px-3 py-1 text-meta font-medium text-ink-soft">
          {TASK_STATUS_LABELS[t.status]}
        </span>
        {t.description ? <p className="text-sm whitespace-pre-line text-ink">{t.description}</p> : null}
      </Card>
      {can(ctx.role, "content.write") ? (
        <Card title="Modifier">
          <ActionForm action={updateTaskAction} submitLabel="Enregistrer" labels={TASK_FIELD_LABELS}>
            <input type="hidden" name="id" value={t.id} />
            <TaskFields
              members={members.map((m) => ({ value: m.id, label: m.displayName }))}
              defaults={{
                title: t.title,
                description: t.description ?? "",
                priority: t.priority,
                dueOn: t.dueOn ?? "",
                assigneeMemberId: t.assigneeMemberId ?? "",
              }}
            />
          </ActionForm>
          <DangerRow label="Supprimer cette tâche">
            <ActionButton action={deleteTaskAction} id={t.id} label="Supprimer" variant="danger" />
          </DangerRow>
        </Card>
      ) : null}
    </div>
  );
}
