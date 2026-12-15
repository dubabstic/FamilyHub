import { z } from "zod";
import { idSchema, isoDay, optionalText } from "@/lib/validation";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TASK_PRIORITIES = ["low", "normal", "high"] as const;

const emptyToNull = <T extends z.ZodType>(schema: T) =>
  schema.or(z.literal("").transform(() => null)).nullable().optional().transform((v) => v ?? null);

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Le titre est obligatoire.").max(120, "120 caractères maximum."),
  description: optionalText(2000),
  priority: z.enum(TASK_PRIORITIES, "Priorité invalide.").default("normal"),
  dueOn: emptyToNull(isoDay),
  assigneeMemberId: emptyToNull(idSchema),
});
export type TaskInput = z.input<typeof taskSchema>;

export const taskStatusSchema = z.enum(TASK_STATUSES, "Statut invalide.");
