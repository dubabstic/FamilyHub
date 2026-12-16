/**
 * Batch cooking : lots de portions préparées à l'avance (frigo ou congélateur),
 * pour un ou plusieurs enfants, et leur décompte quand on sert.
 */
import { sql } from "drizzle-orm";
import { check, date, foreignKey, index, integer, numeric, pgEnum, pgTable, primaryKey, text, unique, uuid } from "drizzle-orm/pg-core";
import { child } from "@/modules/children/schema";
import { household } from "@/modules/households/schema";
import { mealMoment, recipe } from "@/modules/meals/schema";
import { householdPolicy, idColumn, timestamps } from "@/server/db/rls";

export const batchStorage = pgEnum("batch_storage", ["fridge", "freezer"]);
export type BatchStorage = (typeof batchStorage.enumValues)[number];

export const batchLot = pgTable(
  "batch_lot",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    /** Recette d'origine ; NULL si nom libre ou recette supprimée (le nom reste dans `label`). */
    recipeId: uuid("recipe_id"),
    label: text("label").notNull(),
    moment: mealMoment("moment").notNull().default("meal"),
    storage: batchStorage("storage").notNull().default("fridge"),
    preparedOn: date("prepared_on", { mode: "string" }).notNull(),
    portionsMade: integer("portions_made").notNull(),
    portionsLeft: integer("portions_left").notNull(),
    portionSize: numeric("portion_size", { precision: 8, scale: 2, mode: "number" }),
    portionUnit: text("portion_unit"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [
    unique("batch_lot_household_id_id_key").on(t.householdId, t.id),
    index("batch_lot_household_idx").on(t.householdId, t.storage),
    foreignKey({
      name: "batch_lot_recipe_fk",
      columns: [t.householdId, t.recipeId],
      foreignColumns: [recipe.householdId, recipe.id],
    }).onDelete("set null"), // en migration : SET NULL ("recipe_id") seulement
    check("batch_lot_portions", sql`${t.portionsMade} between 1 and 100 and ${t.portionsLeft} between 0 and ${t.portionsMade}`),
    householdPolicy("batch_lot", t.householdId),
  ],
);

export const batchLotChild = pgTable(
  "batch_lot_child",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    lotId: uuid("lot_id").notNull(),
    childId: uuid("child_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.lotId, t.childId] }),
    foreignKey({
      name: "batch_lot_child_lot_fk",
      columns: [t.householdId, t.lotId],
      foreignColumns: [batchLot.householdId, batchLot.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "batch_lot_child_child_fk",
      columns: [t.householdId, t.childId],
      foreignColumns: [child.householdId, child.id],
    }).onDelete("cascade"),
    householdPolicy("batch_lot_child", t.householdId),
  ],
);
