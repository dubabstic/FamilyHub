import { z } from "zod";
import { isoDay, optionalText } from "@/lib/validation";

export const childSchema = z.object({
  firstName: z.string().trim().min(1, "Le prénom est obligatoire.").max(60, "60 caractères maximum."),
  birthDate: isoDay.refine(
    (value) => value <= new Date().toISOString().slice(0, 10) && value >= "1990-01-01",
    "Date de naissance invalide.",
  ),
  notes: optionalText(2000),
});
export type ChildInput = z.input<typeof childSchema>;

export const CHILD_ENTRY_KINDS = ["key_info", "note", "observation"] as const;

export const childEntrySchema = z.object({
  kind: z.enum(CHILD_ENTRY_KINDS, "Type invalide."),
  title: z.string().trim().min(1, "Le titre est obligatoire.").max(120, "120 caractères maximum."),
  body: optionalText(5000),
  occurredOn: isoDay,
});
export type ChildEntryInput = z.input<typeof childEntrySchema>;
