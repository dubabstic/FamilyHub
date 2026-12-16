import { z } from "zod";
import { idSchema, isoDay, optionalNumber, optionalText } from "@/lib/validation";
import { CATEGORY_VALUES } from "@/modules/shopping/categories";
import { FOOD_GROUPS } from "./foods";

export const MEAL_SLOTS = ["breakfast", "lunch", "snack", "dinner"] as const;
export const MEAL_MOMENTS = ["meal", "snack"] as const;

/** Valeur de la case « Adultes », envoyée avec les enfants dans le champ « Pour ». */
export const ADULTS_VALUE = "adultes";

/** Un repas est pour les adultes, pour un enfant, ou pour les deux : jamais pour personne. */
const hasEater = (v: { forAdults: boolean; childIds: string[] }) => v.forAdults || v.childIds.length > 0;
const FOR_WHOM_ERROR = { path: ["childIds"], message: "Cochez pour qui est ce repas." };

export const recipeSchema = z.object({
  name: z.string().trim().min(1, "Le nom est obligatoire.").max(120, "120 caractères maximum."),
  instructions: optionalText(10000),
  prepMinutes: optionalNumber({ min: 0, max: 1440, integer: true }),
  servings: optionalNumber({ min: 1, max: 50, integer: true }),
  isFavorite: z.boolean().default(false),
  forBaby: z.boolean().default(false),
  moment: z.enum(MEAL_MOMENTS, "Choisissez Repas ou Goûter.").default("meal"),
  portionSize: optionalNumber({ min: 0.1, max: 5000 }),
  portionUnit: optionalText(20),
});
export type RecipeInput = z.input<typeof recipeSchema>;

export const ingredientSchema = z.object({
  name: z.string().trim().min(1, "Le nom de l'ingrédient est obligatoire.").max(80, "80 caractères maximum."),
  quantity: optionalNumber({ min: 0.01, max: 100000 }),
  unit: optionalText(20),
  category: z.enum(CATEGORY_VALUES, "Rayon invalide.").default("autre"),
});
export type IngredientInput = z.input<typeof ingredientSchema>;

export const mealEntrySchema = z
  .object({
    day: isoDay,
    slot: z.enum(MEAL_SLOTS, "Moment du repas invalide."),
    recipeId: idSchema.or(z.literal("").transform(() => null)).nullable().optional().transform((v) => v ?? null),
    label: optionalText(120),
    notes: optionalText(500),
    childIds: z.array(idSchema).max(20).default([]),
    forAdults: z.boolean().default(false),
  })
  .refine((v) => v.recipeId !== null || v.label !== null, {
    path: ["label"],
    message: "Choisissez une recette ou écrivez le repas.",
  })
  .refine(hasEater, FOR_WHOM_ERROR);
export type MealEntryInput = z.input<typeof mealEntrySchema>;

export const foodSchema = z.object({
  name: z.string().trim().min(1, "Le nom de l'aliment est obligatoire.").max(40, "40 caractères maximum."),
  group: z.enum(FOOD_GROUPS, "Famille d'aliment invalide."),
});
export type FoodInput = z.input<typeof foodSchema>;

export const composedMealSchema = z.object({
  day: isoDay,
  slot: z.enum(MEAL_SLOTS, "Moment du repas invalide."),
  foodIds: z
    .array(idSchema)
    .min(1, "Choisissez au moins un aliment.")
    .max(5, "5 aliments maximum.")
    .transform((ids) => [...new Set(ids)]),
  notes: optionalText(500),
  childIds: z.array(idSchema).max(20).default([]),
  forAdults: z.boolean().default(false),
}).refine(hasEater, FOR_WHOM_ERROR);
export type ComposedMealInput = z.input<typeof composedMealSchema>;
