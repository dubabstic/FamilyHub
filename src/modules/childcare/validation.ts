import { z } from "zod";
import { idSchema, isoDay } from "@/lib/validation";

export const RUN_KINDS = ["drop_off", "pick_up"] as const;

export const runSchema = z.object({
  childId: idSchema,
  day: isoDay,
  kind: z.enum(RUN_KINDS, "Trajet invalide."),
  /** null = personne de prévu. */
  memberId: idSchema.nullable(),
});
export type RunInput = z.input<typeof runSchema>;

export const copyWeekSchema = z.object({ childId: idSchema, monday: isoDay });
