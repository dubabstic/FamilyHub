import type { FoodGroup } from "./foods";
import type { MealSlot } from "./schema";

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: "Petit-déjeuner",
  lunch: "Déjeuner",
  snack: "Goûter",
  dinner: "Dîner",
};

export const MEAL_FIELD_LABELS = {
  name: "Nom",
  instructions: "Préparation",
  prepMinutes: "Temps (min)",
  servings: "Portions",
  quantity: "Quantité",
  unit: "Unité",
  category: "Rayon",
  day: "Jour",
  slot: "Moment",
  recipeId: "Recette",
  label: "Repas",
  notes: "Notes",
  foodIds: "Aliments",
  childIds: "Pour",
  group: "Famille",
};

export const FOOD_GROUP_LABELS: Record<FoodGroup, string> = {
  vegetable: "Légumes",
  starch: "Féculents",
  protein: "Protéines",
  fruit: "Fruits",
};
