/**
 * Listes de courses partagées entre les membres du foyer.
 */
import {
  foreignKey,
  index,
  numeric,
  pgTable,
  text,
  timestamp,
  primaryKey,
  unique,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";
import { household, householdMember } from "@/modules/households/schema";
import { householdPolicy, idColumn, timestamps } from "@/server/db/rls";

export const shoppingList = pgTable(
  "shopping_list",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    unique("shopping_list_household_id_id_key").on(t.householdId, t.id),
    householdPolicy("shopping_list", t.householdId),
  ],
);

export const shoppingItem = pgTable(
  "shopping_item",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    listId: uuid("list_id").notNull(),
    name: text("name").notNull(),
    quantity: numeric("quantity", { precision: 10, scale: 2, mode: "number" }),
    unit: text("unit"),
    category: text("category").notNull().default("autre"),
    /** Vrai si l'article vient des menus planifiés. */
    fromMealPlan: boolean("from_meal_plan").notNull().default(false),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
    checkedByMemberId: uuid("checked_by_member_id"),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: "shopping_item_list_fk",
      columns: [t.householdId, t.listId],
      foreignColumns: [shoppingList.householdId, shoppingList.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "shopping_item_checked_by_fk",
      columns: [t.householdId, t.checkedByMemberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("set null"),
    index("shopping_item_list_idx").on(t.householdId, t.listId),
    householdPolicy("shopping_item", t.householdId),
  ],
);

/**
 * Rayons corrigés à la main par le foyer : la prochaine fois, l'article est rangé au même endroit.
 * La clé est le nom simplifié (minuscules, sans accents, au singulier : voir itemKey).
 */
export const shoppingCategoryMemory = pgTable(
  "shopping_category_memory",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    itemKey: text("item_key").notNull(),
    category: text("category").notNull(),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.householdId, t.itemKey] }),
    householdPolicy("shopping_category_memory", t.householdId),
  ],
);
