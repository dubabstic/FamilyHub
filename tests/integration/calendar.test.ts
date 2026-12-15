import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as calendar from "@/modules/calendar/service";
import * as children from "@/modules/children/service";
import * as households from "@/modules/households/service";
import { closeDb } from "@/server/db/client";
import { adminPool, resetDatabase } from "../support/db";
import { addParent, createFamily, type Family } from "../support/families";

let a: Family;
let b: Family;

beforeEach(async () => {
  await resetDatabase();
  a = await createFamily("A");
  b = await createFamily("B");
});
afterAll(async () => {
  await closeDb();
  await adminPool.end();
});

const base = { title: "Pédiatre", type: "medical" as const, startDate: "2026-12-20", startTime: "14:30" };

describe("agenda", () => {
  it("crée un rendez-vous avec responsables et enfants, stocké en UTC", async () => {
    const bob = await addParent(a, "Bob");
    const lea = await children.createChild(a.ctx, { firstName: "Léa", birthDate: "2024-01-01" });
    const created = await calendar.createEvent(a.ctx, {
      ...base,
      endTime: "15:00",
      location: "Cabinet",
      assigneeIds: [bob.ctx.memberId, a.ctx.memberId],
      childIds: [lea.id],
    });
    expect(created.startsAt.toISOString()).toBe("2026-12-20T13:30:00.000Z");
    expect(created.endsAt?.toISOString()).toBe("2026-12-20T14:00:00.000Z");
    const found = await calendar.getEvent(a.ctx, created.id);
    expect(found.assignees.map((x) => x.name).sort()).toEqual(["A", "Bob"]);
    expect(found.children.map((x) => x.name)).toEqual(["Léa"]);
  });

  it("liste par période, y compris les événements sur plusieurs jours", async () => {
    await calendar.createEvent(a.ctx, { ...base, title: "Avant", startDate: "2026-12-01" });
    await calendar.createEvent(a.ctx, { ...base, title: "Dedans" });
    await calendar.createEvent(a.ctx, {
      title: "Vacances",
      type: "family",
      allDay: true,
      startDate: "2026-12-10",
      endDate: "2026-12-22",
    });
    const list = await calendar.listEvents(a.ctx, "2026-12-15", 14);
    expect(list.map((e) => e.title)).toEqual(["Vacances", "Dedans"]);
  });

  it("modifie et remplace responsables et enfants ; supprime", async () => {
    const created = await calendar.createEvent(a.ctx, { ...base, assigneeIds: [a.ctx.memberId] });
    await calendar.updateEvent(a.ctx, created.id, { ...base, title: "Vaccin", assigneeIds: [] });
    const found = await calendar.getEvent(a.ctx, created.id);
    expect(found.title).toBe("Vaccin");
    expect(found.assignees).toEqual([]);
    await calendar.deleteEvent(a.ctx, created.id);
    await expect(calendar.getEvent(a.ctx, created.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("valide la saisie : heure manquante, fin avant début", async () => {
    await expect(calendar.createEvent(a.ctx, { ...base, startTime: "" })).rejects.toThrow();
    await expect(calendar.createEvent(a.ctx, { ...base, endTime: "10:00" })).rejects.toThrow();
    await expect(calendar.createEvent(a.ctx, { ...base, endDate: "2026-12-19" })).rejects.toThrow();
  });

  it("un responsable qui quitte le foyer disparaît de l'événement, qui reste", async () => {
    const bob = await addParent(a, "Bob");
    const created = await calendar.createEvent(bob.ctx, { ...base, assigneeIds: [bob.ctx.memberId] });
    await households.removeMember(a.ctx, bob.ctx.memberId);
    const found = await calendar.getEvent(a.ctx, created.id);
    expect(found.assignees).toEqual([]);
    expect(found.createdByMemberId).toBeNull();
  });
});

describe("isolation entre foyers", () => {
  it("A ne voit ni ne modifie les événements de B", async () => {
    const evB = await calendar.createEvent(b.ctx, base);
    expect(await calendar.listEvents(a.ctx, "2026-12-15", 14)).toHaveLength(0);
    await expect(calendar.getEvent(a.ctx, evB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(calendar.updateEvent(a.ctx, evB.id, { ...base, title: "Pirate" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(calendar.deleteEvent(a.ctx, evB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await calendar.getEvent(b.ctx, evB.id)).title).toBe("Pédiatre");
  });

  it("A ne peut pas désigner un membre ou un enfant de B", async () => {
    const kidB = await children.createChild(b.ctx, { firstName: "Enfant B", birthDate: "2022-01-01" });
    await expect(calendar.createEvent(a.ctx, { ...base, assigneeIds: [b.ctx.memberId] })).rejects.toMatchObject({
      code: "VALIDATION",
    });
    await expect(calendar.createEvent(a.ctx, { ...base, childIds: [kidB.id] })).rejects.toMatchObject({
      code: "VALIDATION",
    });
    const evA = await calendar.createEvent(a.ctx, base);
    await expect(
      adminPool.query(`insert into event_child (household_id, event_id, child_id) values ($1, $2, $3)`, [
        a.ctx.householdId,
        evA.id,
        kidB.id,
      ]),
    ).rejects.toThrow(/event_child_child_fk/);
  });
});
