import "server-only";
import { addDaysTo, zonedToUtc } from "@/lib/dates";
import { idSchema, isoDay } from "@/lib/validation";
import type { HouseholdContext } from "@/server/context-types";
import { assertChildrenInHousehold, assertMembersInHousehold } from "@/server/db/references";
import { withHousehold } from "@/server/db/tenant";
import { notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import * as repo from "./repository";
import { eventSchema, type EventInput } from "./validation";

/** Transforme la saisie (jours et heures du foyer) en instants UTC à stocker. */
function toValues(ctx: HouseholdContext, input: EventInput) {
  const data = eventSchema.parse(input);
  const tz = ctx.timezone;
  const startsAt = zonedToUtc(data.startDate, data.allDay ? null : data.startTime, tz);
  let endsAt: Date | null = null;
  if (data.allDay) {
    endsAt = data.endDate && data.endDate !== data.startDate ? zonedToUtc(data.endDate, null, tz) : null;
  } else if (data.endTime) {
    endsAt = zonedToUtc(data.endDate ?? data.startDate, data.endTime, tz);
  }
  return {
    values: {
      title: data.title,
      type: data.type,
      allDay: data.allDay,
      startsAt,
      endsAt,
      location: data.location,
      notes: data.notes,
    },
    assigneeIds: data.assigneeIds,
    childIds: data.childIds,
  };
}

/** Événements de `days` jours à partir de `fromDay` (jours du foyer). */
export async function listEvents(ctx: HouseholdContext, fromDay: string, days: number) {
  assertCan(ctx.role, "content.read");
  const from = isoDay.parse(fromDay);
  const span = Math.min(Math.max(Math.trunc(days), 1), 62);
  return withHousehold(ctx, (tx) =>
    repo.listEventsBetween(
      tx,
      ctx.householdId,
      zonedToUtc(from, null, ctx.timezone),
      zonedToUtc(addDaysTo(from, span), null, ctx.timezone),
    ),
  );
}

export async function getEvent(ctx: HouseholdContext, eventId: string) {
  assertCan(ctx.role, "content.read");
  const id = idSchema.safeParse(eventId);
  if (!id.success) throw notFound("Événement introuvable.");
  const found = await withHousehold(ctx, (tx) => repo.findEvent(tx, ctx.householdId, id.data));
  if (!found) throw notFound("Événement introuvable.");
  return found;
}

export async function createEvent(ctx: HouseholdContext, input: EventInput) {
  assertCan(ctx.role, "content.write");
  const { values, assigneeIds, childIds } = toValues(ctx, input);
  return withHousehold(ctx, async (tx) => {
    await assertMembersInHousehold(tx, ctx.householdId, assigneeIds);
    await assertChildrenInHousehold(tx, ctx.householdId, childIds);
    const created = await repo.insertEvent(tx, ctx.householdId, ctx.memberId, values);
    await repo.replaceLinks(tx, ctx.householdId, created.id, assigneeIds, childIds);
    return created;
  });
}

export async function updateEvent(ctx: HouseholdContext, eventId: string, input: EventInput) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(eventId);
  const { values, assigneeIds, childIds } = toValues(ctx, input);
  await withHousehold(ctx, async (tx) => {
    if (!(await repo.updateEvent(tx, ctx.householdId, id, values))) throw notFound("Événement introuvable.");
    await assertMembersInHousehold(tx, ctx.householdId, assigneeIds);
    await assertChildrenInHousehold(tx, ctx.householdId, childIds);
    await repo.replaceLinks(tx, ctx.householdId, id, assigneeIds, childIds);
  });
}

export async function deleteEvent(ctx: HouseholdContext, eventId: string) {
  assertCan(ctx.role, "content.write");
  const id = idSchema.parse(eventId);
  const done = await withHousehold(ctx, (tx) => repo.deleteEvent(tx, ctx.householdId, id));
  if (!done) throw notFound("Événement introuvable.");
}
