/**
 * Agenda partagé : événements, responsables (membres) et enfants concernés.
 * Un événement « personnel » est visible par tout le foyer (décision du 15/12/2026).
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { child } from "@/modules/children/schema";
import { household, householdMember } from "@/modules/households/schema";
import { householdPolicy, idColumn, timestamps } from "@/server/db/rls";

export const eventType = pgEnum("event_type", ["family", "personal", "medical", "activity", "outing"]);
export type EventType = (typeof eventType.enumValues)[number];

export const event = pgTable(
  "event",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: eventType("type").notNull(),
    /** Début (UTC). Pour un événement « journée entière » : minuit du jour, heure du foyer. */
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    /** Fin (UTC), facultative. Pour « journée entière » : minuit du dernier jour. */
    endsAt: timestamp("ends_at", { withTimezone: true }),
    allDay: boolean("all_day").notNull().default(false),
    location: text("location"),
    notes: text("notes"),
    createdByMemberId: uuid("created_by_member_id"),
    ...timestamps,
  },
  (t) => [
    unique("event_household_id_id_key").on(t.householdId, t.id),
    index("event_household_starts_idx").on(t.householdId, t.startsAt),
    check("event_ends_after_start", sql`${t.endsAt} is null or ${t.endsAt} >= ${t.startsAt}`),
    foreignKey({
      name: "event_created_by_fk",
      columns: [t.householdId, t.createdByMemberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("set null"),
    householdPolicy("event", t.householdId),
  ],
);

export const eventAssignee = pgTable(
  "event_assignee",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").notNull(),
    memberId: uuid("member_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.eventId, t.memberId] }),
    foreignKey({
      name: "event_assignee_event_fk",
      columns: [t.householdId, t.eventId],
      foreignColumns: [event.householdId, event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "event_assignee_member_fk",
      columns: [t.householdId, t.memberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("cascade"),
    householdPolicy("event_assignee", t.householdId),
  ],
);

export const eventChild = pgTable(
  "event_child",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").notNull(),
    childId: uuid("child_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.eventId, t.childId] }),
    foreignKey({
      name: "event_child_event_fk",
      columns: [t.householdId, t.eventId],
      foreignColumns: [event.householdId, event.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "event_child_child_fk",
      columns: [t.householdId, t.childId],
      foreignColumns: [child.householdId, child.id],
    }).onDelete("cascade"),
    householdPolicy("event_child", t.householdId),
  ],
);
