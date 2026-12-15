import { Field, Select, TextArea } from "@/components/ui/form";
import { TASK_PRIORITY_LABELS } from "@/modules/tasks/labels";
import { TASK_PRIORITIES } from "@/modules/tasks/validation";

export function TaskFields({
  members,
  defaults = {},
}: {
  members: { value: string; label: string }[];
  defaults?: { title?: string; description?: string; priority?: string; dueOn?: string; assigneeMemberId?: string };
}) {
  return (
    <>
      <Field label="Titre" name="title" required maxLength={120} defaultValue={defaults.title} />
      <TextArea label="Description (facultatif)" name="description" maxLength={2000} defaultValue={defaults.description} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Select
          label="Attribuée à"
          name="assigneeMemberId"
          defaultValue={defaults.assigneeMemberId ?? ""}
          options={[{ value: "", label: "Personne" }, ...members]}
        />
        <Field label="Échéance" name="dueOn" type="date" defaultValue={defaults.dueOn} />
        <Select
          label="Priorité"
          name="priority"
          defaultValue={defaults.priority ?? "normal"}
          options={TASK_PRIORITIES.map((p) => ({ value: p, label: TASK_PRIORITY_LABELS[p] }))}
        />
      </div>
    </>
  );
}
