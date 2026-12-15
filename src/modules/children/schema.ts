/**
 * Enfants : profil et historique d'informations (infos clés, notes, observations).
 * L'âge n'est jamais stocké : il est calculé depuis birth_date.
 * Les futurs suivis (sommeil, repas, développement) auront leurs propres tables
 * reliées à (household_id, child_id).
 */
import { date, foreignKey, index, pgEnum, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { household, householdMember } from "@/modules/households/schema";
import { householdPolicy, idColumn, timestamps } from "@/server/db/rls";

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
    householdPolicy("child", t.householdId),
  ],
);

export const childEntryKind = pgEnum("child_entry_kind", ["key_info", "note", "observation"]);
export type ChildEntryKind = (typeof childEntryKind.enumValues)[number];

export const childEntry = pgTable(
  "child_entry",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    childId: uuid("child_id").notNull(),
    kind: childEntryKind("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    /** Auteur ; devient NULL si le membre quitte le foyer (l'entrée est conservée). */
    authorMemberId: uuid("author_member_id"),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: "child_entry_child_fk",
      columns: [t.householdId, t.childId],
      foreignColumns: [child.householdId, child.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "child_entry_author_fk",
      columns: [t.householdId, t.authorMemberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("set null"),
    index("child_entry_child_idx").on(t.householdId, t.childId, t.occurredOn),
    householdPolicy("child_entry", t.householdId),
  ],
);
