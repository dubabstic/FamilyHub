import type { TaskPriority, TaskStatus } from "./schema";

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "À faire",
  in_progress: "En cours",
  done: "Terminé",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Basse",
  normal: "Normale",
  high: "Haute",
};

export const TASK_FIELD_LABELS = {
  title: "Titre",
  description: "Description",
  priority: "Priorité",
  dueOn: "Échéance",
  assigneeMemberId: "Attribuée à",
  status: "Statut",
};
