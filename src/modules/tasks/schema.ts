/**
 * Tâches du foyer. `task_series` prépare les tâches récurrentes : chaque occurrence
 * deviendra une vraie tâche (cochable indépendamment). L'écran de récurrence viendra plus tard.
 */
import {
  boolean,
  date,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { household, householdMember } from "@/modules/households/schema";
import { householdPolicy, idColumn, timestamps } from "@/server/db/rls";

export const taskStatus = pgEnum("task_status", ["todo", "in_progress", "done"]);
export type TaskStatus = (typeof taskStatus.enumValues)[number];
export const taskPriority = pgEnum("task_priority", ["low", "normal", "high"]);
export type TaskPriority = (typeof taskPriority.enumValues)[number];

export const taskSeries = pgTable(
  "task_series",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    priority: taskPriority("priority").notNull().default("normal"),
    assigneeMemberId: uuid("assignee_member_id"),
    /** Règle de répétition au format standard RRULE, ex. « FREQ=WEEKLY;BYDAY=MO ». */
    rule: text("rule").notNull(),
    nextOccurrenceOn: date("next_occurrence_on", { mode: "string" }),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    unique("task_series_household_id_id_key").on(t.householdId, t.id),
    foreignKey({
      name: "task_series_assignee_fk",
      columns: [t.householdId, t.assigneeMemberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("set null"),
    householdPolicy("task_series", t.householdId),
  ],
);

export const task = pgTable(
  "task",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    status: taskStatus("status").notNull().default("todo"),
    priority: taskPriority("priority").notNull().default("normal"),
    dueOn: date("due_on", { mode: "string" }),
    assigneeMemberId: uuid("assignee_member_id"),
    createdByMemberId: uuid("created_by_member_id"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    seriesId: uuid("series_id"),
    ...timestamps,
  },
  (t) => [
    index("task_household_status_idx").on(t.householdId, t.status, t.dueOn),
    foreignKey({
      name: "task_assignee_fk",
      columns: [t.householdId, t.assigneeMemberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("set null"),
    foreignKey({
      name: "task_created_by_fk",
      columns: [t.householdId, t.createdByMemberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("set null"),
    foreignKey({
      name: "task_series_fk",
      columns: [t.householdId, t.seriesId],
      foreignColumns: [taskSeries.householdId, taskSeries.id],
    }).onDelete("set null"),
    householdPolicy("task", t.householdId),
  ],
);
