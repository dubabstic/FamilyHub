import { z } from "zod";
import { idSchema, isoDay, optionalText } from "@/lib/validation";

export const EVENT_TYPES = ["family", "personal", "medical", "activity", "outing"] as const;

const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide.")
  .or(z.literal("").transform(() => null))
  .nullable()
  .optional()
  .transform((value) => value ?? null);

export const eventSchema = z
  .object({
    title: z.string().trim().min(1, "Le titre est obligatoire.").max(120, "120 caractères maximum."),
    type: z.enum(EVENT_TYPES, "Type invalide."),
    allDay: z.boolean().default(false),
    startDate: isoDay,
    startTime: time,
    endDate: isoDay.or(z.literal("").transform(() => null)).nullable().optional().transform((v) => v ?? null),
    endTime: time,
    location: optionalText(200),
    notes: optionalText(2000),
    assigneeIds: z.array(idSchema).max(20).default([]),
    childIds: z.array(idSchema).max(20).default([]),
  })
  .superRefine((value, ctx) => {
    if (!value.allDay && !value.startTime) {
      ctx.addIssue({ code: "custom", path: ["startTime"], message: "Indiquez l'heure de début (ou « journée entière »)." });
    }
    const endDate = value.endDate ?? value.startDate;
    if (endDate < value.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "La fin doit être après le début." });
    }
    if (!value.allDay && value.endTime && value.startTime && endDate === value.startDate && value.endTime < value.startTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "La fin doit être après le début." });
    }
  });
export type EventInput = z.input<typeof eventSchema>;
