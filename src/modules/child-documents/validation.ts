import { z } from "zod";
import { isoDay } from "@/lib/validation";
import { DOCUMENT_CATEGORIES } from "./labels";

export const documentMetaSchema = z.object({
  title: z.string().trim().min(1, "Le nom est obligatoire.").max(120, "120 caractères maximum."),
  category: z.enum(DOCUMENT_CATEGORIES, "Type invalide."),
  expiresOn: z
    .union([isoDay, z.literal("")])
    .nullable()
    .optional()
    .transform((value) => (value ? value : null)),
});
export type DocumentMetaInput = z.input<typeof documentMetaSchema>;
