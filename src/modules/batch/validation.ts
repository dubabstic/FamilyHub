import { z } from "zod";
import { idSchema, isoDay, optionalNumber, optionalText } from "@/lib/validation";
import { MEAL_MOMENTS, MEAL_SLOTS } from "@/modules/meals/validation";

export const BATCH_STORAGES = ["fridge", "freezer"] as const;

const portions = (label: string) =>
  z.coerce.number(`${label} : nombre attendu.`).int(`${label} : nombre entier attendu.`).min(0).max(100, `${label} : 100 maximum.`);

/** Une session de batch : une préparation, rangée au frigo et/ou au congélateur (un lot par rangement). */
export const sessionSchema = z
  .object({
    recipeId: idSchema.or(z.literal("").transform(() => null)).nullable().optional().transform((v) => v ?? null),
    label: optionalText(120),
    moment: z.enum(MEAL_MOMENTS, "Choisissez Repas ou Goûter."),
    fridgePortions: portions("Frigo").default(0),
    freezerPortions: portions("Congélateur").default(0),
    preparedOn: isoDay,
    portionSize: optionalNumber({ min: 0.1, max: 5000 }),
    portionUnit: optionalText(20),
    notes: optionalText(500),
    childIds: z.array(idSchema).max(20).default([]),
    /** Liste de courses où ajouter les ingrédients recalculés ; vide = ne rien ajouter. */
    shoppingListId: idSchema.or(z.literal("").transform(() => null)).nullable().optional().transform((v) => v ?? null),
  })
  .refine((v) => v.recipeId !== null || v.label !== null, {
    path: ["label"],
    message: "Choisissez une recette ou écrivez le nom de la préparation.",
  })
  .refine((v) => v.fridgePortions + v.freezerPortions >= 1, {
    path: ["fridgePortions"],
    message: "Indiquez au moins 1 portion.",
  })
  .refine((v) => v.fridgePortions + v.freezerPortions <= 100, {
    path: ["fridgePortions"],
    message: "100 portions maximum par session.",
  })
  .refine((v) => v.shoppingListId === null || v.recipeId !== null, {
    path: ["shoppingListId"],
    message: "Les courses se calculent depuis une recette.",
  });
export type SessionInput = z.input<typeof sessionSchema>;

/** Servir une portion ; `plan` l'ajoute aussi au planning (jour + moment). */
export const serveSchema = z.object({
  plan: z
    .object({ day: isoDay, slot: z.enum(MEAL_SLOTS, "Moment du repas invalide.") })
    .nullable()
    .default(null),
});
export type ServeInput = z.input<typeof serveSchema>;

export const storageSchema = z.enum(BATCH_STORAGES, "Rangement invalide.");
