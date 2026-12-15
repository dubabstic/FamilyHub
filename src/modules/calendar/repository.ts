import "server-only";
import { and, asc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { child } from "@/modules/children/schema";
import { householdMember } from "@/modules/households/schema";
import type { Tx } from "@/server/db/tenant";
import { event, eventAssignee, eventChild, type EventType } from "./schema";

export type EventValues = {
  title: string;
  type: EventType;
  startsAt: Date;
  endsAt: Date | null;
  allDay: boolean;
  location: string | null;
  notes: string | null;
};

/** Événements qui chevauchent [from, to). */
export async function listEventsBetween(tx: Tx, householdId: string, from: Date, to: Date) {
  const events = await tx
    .select()
    .from(event)
    .where(
      and(
        eq(event.householdId, householdId),
        lt(event.startsAt, to),
        gte(sql`coalesce(${event.endsAt}, ${event.startsAt})`, from),
      ),
    )
    .orderBy(asc(event.startsAt), asc(event.title));
  return withLinks(tx, householdId, events);
}

export async function findEvent(tx: Tx, householdId: string, id: string) {
  const rows = await tx.select().from(event).where(and(eq(event.householdId, householdId), eq(event.id, id)));
  const [withLinked] = await withLinks(tx, householdId, rows);
  return withLinked;
}

async function withLinks<T extends { id: string }>(tx: Tx, householdId: string, events: T[]) {
  if (events.length === 0) return [];
  const ids = events.map((e) => e.id);
  const [assignees, children] = await Promise.all([
    tx
      .select({ eventId: eventAssignee.eventId, id: householdMember.id, name: householdMember.displayName })
      .from(eventAssignee)
      .innerJoin(householdMember, eq(householdMember.id, eventAssignee.memberId))
      .where(and(eq(eventAssignee.householdId, householdId), inArray(eventAssignee.eventId, ids))),
    tx
      .select({ eventId: eventChild.eventId, id: child.id, name: child.firstName })
      .from(eventChild)
      .innerJoin(child, eq(child.id, eventChild.childId))
      .where(and(eq(eventChild.householdId, householdId), inArray(eventChild.eventId, ids))),
  ]);
  return events.map((e) => ({
    ...e,
    assignees: assignees.filter((a) => a.eventId === e.id).map(({ id, name }) => ({ id, name })),
    children: children.filter((c) => c.eventId === e.id).map(({ id, name }) => ({ id, name })),
  }));
}

export async function insertEvent(tx: Tx, householdId: string, createdByMemberId: string, values: EventValues) {
  const [row] = await tx.insert(event).values({ householdId, createdByMemberId, ...values }).returning();
  return row!;
}

export async function updateEvent(tx: Tx, householdId: string, id: string, values: EventValues) {
  const rows = await tx
    .update(event)
    .set(values)
    .where(and(eq(event.householdId, householdId), eq(event.id, id)))
    .returning({ id: event.id });
  return rows.length > 0;
}

export async function replaceLinks(
  tx: Tx,
  householdId: string,
  eventId: string,
  assigneeIds: readonly string[],
  childIds: readonly string[],
) {
  await tx.delete(eventAssignee).where(and(eq(eventAssignee.householdId, householdId), eq(eventAssignee.eventId, eventId)));
  await tx.delete(eventChild).where(and(eq(eventChild.householdId, householdId), eq(eventChild.eventId, eventId)));
  if (assigneeIds.length > 0) {
    await tx.insert(eventAssignee).values([...new Set(assigneeIds)].map((memberId) => ({ householdId, eventId, memberId })));
  }
  if (childIds.length > 0) {
    await tx.insert(eventChild).values([...new Set(childIds)].map((childId) => ({ householdId, eventId, childId })));
  }
}

export async function deleteEvent(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(event)
    .where(and(eq(event.householdId, householdId), eq(event.id, id)))
    .returning({ id: event.id });
  return rows.length > 0;
}
