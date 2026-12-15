import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as households from "@/modules/households/service";
import * as tasks from "@/modules/tasks/service";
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

describe("tâches", () => {
  it("création, attribution, tri (échéance puis priorité), statuts, suppression", async () => {
    const bob = await addParent(a, "Bob");
    await tasks.createTask(a.ctx, { title: "Sans échéance", priority: "high" });
    await tasks.createTask(a.ctx, { title: "Vaccin", dueOn: "2026-12-20", priority: "low" });
    const creche = await tasks.createTask(a.ctx, {
      title: "Dossier crèche",
      dueOn: "2026-12-18",
      assigneeMemberId: bob.ctx.memberId,
    });
    let open = await tasks.listOpenTasks(a.ctx);
    expect(open.map((t) => t.title)).toEqual(["Dossier crèche", "Vaccin", "Sans échéance"]);
    expect(open[0]!.assigneeName).toBe("Bob");

    await tasks.setTaskStatus(bob.ctx, creche.id, "in_progress");
    await tasks.setTaskStatus(bob.ctx, creche.id, "done");
    open = await tasks.listOpenTasks(a.ctx);
    expect(open).toHaveLength(2);
    const done = await tasks.listDoneTasks(a.ctx);
    expect(done[0]).toMatchObject({ title: "Dossier crèche", status: "done" });
    expect(done[0]!.completedAt).toBeInstanceOf(Date);

    await tasks.setTaskStatus(a.ctx, creche.id, "todo");
    expect((await tasks.getTask(a.ctx, creche.id)).completedAt).toBeNull();

    await tasks.updateTask(a.ctx, creche.id, { title: "Dossier crèche complet", assigneeMemberId: "" });
    expect(await tasks.getTask(a.ctx, creche.id)).toMatchObject({ title: "Dossier crèche complet", assigneeMemberId: null });
    await tasks.deleteTask(a.ctx, creche.id);
    await expect(tasks.getTask(a.ctx, creche.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("valide la saisie", async () => {
    await expect(tasks.createTask(a.ctx, { title: "" })).rejects.toThrow();
    await expect(tasks.createTask(a.ctx, { title: "X", dueOn: "2026-13-01" })).rejects.toThrow();
    const t = await tasks.createTask(a.ctx, { title: "X" });
    await expect(tasks.setTaskStatus(a.ctx, t.id, "fini" as "done")).rejects.toThrow();
  });

  it("une tâche attribuée à un parent qui quitte le foyer reste, sans attribution", async () => {
    const bob = await addParent(a, "Bob");
    const t = await tasks.createTask(bob.ctx, { title: "Pharmacie", assigneeMemberId: bob.ctx.memberId });
    await households.removeMember(a.ctx, bob.ctx.memberId);
    expect(await tasks.getTask(a.ctx, t.id)).toMatchObject({ assigneeMemberId: null, title: "Pharmacie" });
  });
});

describe("isolation entre foyers", () => {
  it("A ne voit ni ne modifie les tâches de B, et ne peut pas attribuer à un membre de B", async () => {
    const tB = await tasks.createTask(b.ctx, { title: "Tâche B" });
    expect(await tasks.listOpenTasks(a.ctx)).toHaveLength(0);
    await expect(tasks.getTask(a.ctx, tB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(tasks.updateTask(a.ctx, tB.id, { title: "Pirate" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(tasks.setTaskStatus(a.ctx, tB.id, "done")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(tasks.deleteTask(a.ctx, tB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(tasks.createTask(a.ctx, { title: "X", assigneeMemberId: b.ctx.memberId })).rejects.toMatchObject({
      code: "VALIDATION",
    });
    expect((await tasks.getTask(b.ctx, tB.id)).status).toBe("todo");
  });
});
