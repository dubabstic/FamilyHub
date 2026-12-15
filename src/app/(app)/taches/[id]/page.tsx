import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, PageTitle } from "@/components/ui/form";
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
    <>
      <Link href="/taches" className="text-sm underline">
        ← Tâches
      </Link>
      <PageTitle>{t.title}</PageTitle>
      <p className="text-sm text-neutral-700">Statut : {TASK_STATUS_LABELS[t.status]}</p>
      {t.description ? <p className="whitespace-pre-line">{t.description}</p> : null}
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
          <div className="flex items-center justify-between gap-3 border-t border-neutral-200 pt-3 text-sm">
            <span>Supprimer cette tâche :</span>
            <ActionButton action={deleteTaskAction} id={t.id} label="Supprimer" />
          </div>
        </Card>
      ) : null}
    </>
  );
}
