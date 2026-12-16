import { z } from "zod";
import { isoDay, optionalNumber, optionalText } from "@/lib/validation";
import { CATEGORY_VALUES } from "./categories";

export const listNameSchema = z.object({
  name: z.string().trim().min(1, "Le nom de la liste est obligatoire.").max(60, "60 caractères maximum."),
});

export const itemSchema = z.object({
  name: z.string().trim().min(1, "Le nom de l'article est obligatoire.").max(80, "80 caractères maximum."),
  quantity: optionalNumber({ min: 0.01, max: 100000 }),
  unit: optionalText(20),
  category: z.enum(CATEGORY_VALUES, "Rayon invalide.").default("autre"),
});
export type ItemInput = z.input<typeof itemSchema>;

/** Article saisi en une seule case : « 2 oignons », « 500 g de farine », « lait ». */
export const itemTextSchema = z.object({
  text: z.string().trim().min(1, "Écrivez l'article à ajouter.").max(90, "90 caractères maximum."),
});

export const itemEditSchema = itemTextSchema.extend({
  category: z.enum(CATEGORY_VALUES, "Rayon invalide."),
});
export type ItemEditInput = z.input<typeof itemEditSchema>;

export const generateSchema = z
  .object({ fromDay: isoDay, toDay: isoDay })
  .refine((v) => v.toDay >= v.fromDay, { path: ["toDay"], message: "La fin doit être après le début." })
  .refine((v) => Date.parse(v.toDay) - Date.parse(v.fromDay) <= 31 * 86_400_000, {
    path: ["toDay"],
    message: "31 jours maximum.",
  });
