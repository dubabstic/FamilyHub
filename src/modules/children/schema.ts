/**
 * Profils des enfants. L'âge n'est jamais stocké : il est calculé depuis birth_date.
 * Les futurs suivis (sommeil, repas, développement) auront leurs propres tables
 * reliées à (household_id, id).
 */
import { sql } from "drizzle-orm";
import { date, index, pgPolicy, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { household } from "@/modules/households/schema";
import { appRole, currentHouseholdId, idColumn, timestamps } from "@/server/db/rls";

export const child = pgTable(
  "child",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    birthDate: date("birth_date", { mode: "string" }).notNull(),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [
    unique("child_household_id_id_key").on(t.householdId, t.id),
    index("child_household_id_idx").on(t.householdId),
    pgPolicy("child_active", {
      for: "all",
      to: appRole,
      using: sql`${t.householdId} = ${currentHouseholdId}`,
      withCheck: sql`${t.householdId} = ${currentHouseholdId}`,
    }),
  ],
);
