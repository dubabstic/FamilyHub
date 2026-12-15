/**
 * Semaine de crèche : qui dépose et qui va rechercher chaque enfant, jour par jour.
 * Pas de ligne = rien de prévu pour ce trajet.
 */
import { date, foreignKey, index, pgEnum, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { child } from "@/modules/children/schema";
import { household, householdMember } from "@/modules/households/schema";
import { householdPolicy, timestamps } from "@/server/db/rls";

export const childcareRunKind = pgEnum("childcare_run_kind", ["drop_off", "pick_up"]);
export type ChildcareRunKind = (typeof childcareRunKind.enumValues)[number];

export const childcareRun = pgTable(
  "childcare_run",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    childId: uuid("child_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    kind: childcareRunKind("kind").notNull(),
    memberId: uuid("member_id").notNull(),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.childId, t.day, t.kind] }),
    index("childcare_run_day_idx").on(t.householdId, t.day),
    foreignKey({
      name: "childcare_run_child_fk",
      columns: [t.householdId, t.childId],
      foreignColumns: [child.householdId, child.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "childcare_run_member_fk",
      columns: [t.householdId, t.memberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("cascade"),
    householdPolicy("childcare_run", t.householdId),
  ],
);
