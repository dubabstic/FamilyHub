/**
 * Repas : recettes (avec ingrédients et favoris), planning des repas par jour,
 * et aliments à mélanger (légumes, féculents, protéines) pour composer un repas.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { child } from "@/modules/children/schema";
import { household } from "@/modules/households/schema";
import { householdPolicy, idColumn, timestamps } from "@/server/db/rls";

/** Moment pour lequel une recette ou un lot est prévu : un repas ou un goûter. */
export const mealMoment = pgEnum("meal_moment", ["meal", "snack"]);
export type MealMoment = (typeof mealMoment.enumValues)[number];

export const recipe = pgTable(
  "recipe",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    instructions: text("instructions"),
    prepMinutes: integer("prep_minutes"),
    /** Nombre de portions que donne la recette : base du calcul des quantités. */
    servings: integer("servings"),
    isFavorite: boolean("is_favorite").notNull().default(false),
    /** Recette pensée pour bébé (proposée en premier pour le batch cooking). */
    forBaby: boolean("for_baby").notNull().default(false),
    moment: mealMoment("moment").notNull().default("meal"),
    /** Taille d'une portion (ex. 150 g, 1 pot), facultative. */
    portionSize: numeric("portion_size", { precision: 8, scale: 2, mode: "number" }),
    portionUnit: text("portion_unit"),
    ...timestamps,
  },
  (t) => [
    unique("recipe_household_id_id_key").on(t.householdId, t.id),
    index("recipe_household_idx").on(t.householdId),
    householdPolicy("recipe", t.householdId),
  ],
);

export const recipeIngredient = pgTable(
  "recipe_ingredient",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    recipeId: uuid("recipe_id").notNull(),
    name: text("name").notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 2, mode: "number" }),
    unit: text("unit"),
    /** Rayon des courses (voir src/modules/shopping/categories.ts). */
    category: text("category").notNull().default("autre"),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: "recipe_ingredient_recipe_fk",
      columns: [t.householdId, t.recipeId],
      foreignColumns: [recipe.householdId, recipe.id],
    }).onDelete("cascade"),
    index("recipe_ingredient_recipe_idx").on(t.householdId, t.recipeId),
    householdPolicy("recipe_ingredient", t.householdId),
  ],
);

export const mealSlot = pgEnum("meal_slot", ["breakfast", "lunch", "snack", "dinner"]);
export type MealSlot = (typeof mealSlot.enumValues)[number];

export const mealPlanEntry = pgTable(
  "meal_plan_entry",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    slot: mealSlot("slot").notNull(),
    /** Recette utilisée ; NULL si repas en texte libre ou recette supprimée. */
    recipeId: uuid("recipe_id"),
    label: text("label"),
    notes: text("notes"),
    /** Repas des adultes. Le repas est pour bébé si un enfant y est lié ; il peut être pour les deux. */
    forAdults: boolean("for_adults").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    unique("meal_plan_entry_household_id_id_key").on(t.householdId, t.id),
    index("meal_plan_entry_day_idx").on(t.householdId, t.day),
    foreignKey({
      name: "meal_plan_entry_recipe_fk",
      columns: [t.householdId, t.recipeId],
      foreignColumns: [recipe.householdId, recipe.id],
    }).onDelete("set null"),
    check("meal_plan_entry_has_content", sql`${t.recipeId} is not null or ${t.label} is not null`),
    householdPolicy("meal_plan_entry", t.householdId),
  ],
);

export const mealPlanEntryChild = pgTable(
  "meal_plan_entry_child",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    entryId: uuid("entry_id").notNull(),
    childId: uuid("child_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.entryId, t.childId] }),
    foreignKey({
      name: "meal_plan_entry_child_entry_fk",
      columns: [t.householdId, t.entryId],
      foreignColumns: [mealPlanEntry.householdId, mealPlanEntry.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "meal_plan_entry_child_child_fk",
      columns: [t.householdId, t.childId],
      foreignColumns: [child.householdId, child.id],
    }).onDelete("cascade"),
    householdPolicy("meal_plan_entry_child", t.householdId),
  ],
);

export const foodGroup = pgEnum("food_group", ["vegetable", "starch", "protein", "fruit"]);

/** Aliments proposés pour composer un repas. Un aliment masqué reste dans les repas déjà prévus. */
export const food = pgTable(
  "food",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    group: foodGroup("food_group").notNull(),
    /** Rayon des courses (voir src/modules/shopping/categories.ts). */
    category: text("category").notNull().default("autre"),
    isHidden: boolean("is_hidden").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    unique("food_household_id_id_key").on(t.householdId, t.id),
    uniqueIndex("food_household_name_key").on(t.householdId, sql`lower(${t.name})`),
    householdPolicy("food", t.householdId),
  ],
);

export const mealPlanEntryFood = pgTable(
  "meal_plan_entry_food",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    entryId: uuid("entry_id").notNull(),
    foodId: uuid("food_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.entryId, t.foodId] }),
    foreignKey({
      name: "meal_plan_entry_food_entry_fk",
      columns: [t.householdId, t.entryId],
      foreignColumns: [mealPlanEntry.householdId, mealPlanEntry.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "meal_plan_entry_food_food_fk",
      columns: [t.householdId, t.foodId],
      foreignColumns: [food.householdId, food.id],
    }).onDelete("cascade"),
    householdPolicy("meal_plan_entry_food", t.householdId),
  ],
);
