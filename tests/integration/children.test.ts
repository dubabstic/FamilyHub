import { afterAll, beforeEach, describe, expect, it } from "vitest";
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

describe("profils des enfants", () => {
  it("créer, lister (du plus âgé au plus jeune), modifier, supprimer", async () => {
    const lea = await children.createChild(a.ctx, { firstName: " Léa ", birthDate: "2023-05-10" });
    await children.createChild(a.ctx, { firstName: "Tom", birthDate: "2021-02-01", notes: "  " });
    const list = await children.listChildren(a.ctx);
    expect(list.map((c) => c.firstName)).toEqual(["Tom", "Léa"]);
    expect(list[0]!.notes).toBeNull();

    await children.updateChild(a.ctx, lea.id, { firstName: "Léa", birthDate: "2023-05-11", notes: "Doudou lapin" });
    expect((await children.getChild(a.ctx, lea.id)).notes).toBe("Doudou lapin");

    await children.deleteChild(a.ctx, lea.id);
    expect(await children.listChildren(a.ctx)).toHaveLength(1);
  });

  it("refuse un prénom vide et une date de naissance future ou invalide", async () => {
    await expect(children.createChild(a.ctx, { firstName: "", birthDate: "2023-01-01" })).rejects.toThrow();
    await expect(children.createChild(a.ctx, { firstName: "X", birthDate: "2999-01-01" })).rejects.toThrow();
    await expect(children.createChild(a.ctx, { firstName: "X", birthDate: "2023-02-30" })).rejects.toThrow();
  });

  it("le second parent peut aussi gérer les enfants", async () => {
    const parent = await addParent(a, "Bob");
    const kid = await children.createChild(parent.ctx, { firstName: "Léa", birthDate: "2023-05-10" });
    expect((await children.listChildren(a.ctx)).map((c) => c.id)).toEqual([kid.id]);
  });
});

describe("historique d'informations", () => {
  it("ajout, tri du plus récent au plus ancien, auteur, suppression", async () => {
    const kid = await children.createChild(a.ctx, { firstName: "Léa", birthDate: "2023-05-10" });
    await children.addEntry(a.ctx, kid.id, { kind: "key_info", title: "Allergie arachides", occurredOn: "2024-01-05" });
    const obs = await children.addEntry(a.ctx, kid.id, {
      kind: "observation",
      title: "Premiers pas",
      body: "Dans le salon",
      occurredOn: "2024-06-01",
    });
    const entries = await children.listEntries(a.ctx, kid.id);
    expect(entries.map((e) => e.title)).toEqual(["Premiers pas", "Allergie arachides"]);
    expect(entries[0]!.authorName).toBe("A");

    await children.deleteEntry(a.ctx, obs.id);
    expect(await children.listEntries(a.ctx, kid.id)).toHaveLength(1);
  });

  it("l'historique survit au départ de son auteur ; il disparaît avec l'enfant", async () => {
    const parent = await addParent(a, "Bob");
    const kid = await children.createChild(a.ctx, { firstName: "Léa", birthDate: "2023-05-10" });
    await children.addEntry(parent.ctx, kid.id, { kind: "note", title: "Note de Bob", occurredOn: "2024-01-01" });
    await households.removeMember(a.ctx, parent.ctx.memberId);
    const entries = await children.listEntries(a.ctx, kid.id);
    expect(entries).toHaveLength(1);
    expect(entries[0]!.authorName).toBeNull();

    await children.deleteChild(a.ctx, kid.id);
    const left = await adminPool.query("select count(*)::int as n from child_entry");
    expect(left.rows[0].n).toBe(0);
  });
});

describe("isolation entre foyers", () => {
  it("A ne voit, ne modifie ni ne supprime les enfants de B", async () => {
    const kidB = await children.createChild(b.ctx, { firstName: "Enfant B", birthDate: "2022-01-01" });
    expect(await children.listChildren(a.ctx)).toHaveLength(0);
    await expect(children.getChild(a.ctx, kidB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      children.updateChild(a.ctx, kidB.id, { firstName: "Pirate", birthDate: "2022-01-01" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(children.deleteChild(a.ctx, kidB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await children.getChild(b.ctx, kidB.id)).firstName).toBe("Enfant B");
  });

  it("A ne peut ni écrire ni effacer dans l'historique d'un enfant de B", async () => {
    const kidB = await children.createChild(b.ctx, { firstName: "Enfant B", birthDate: "2022-01-01" });
    const entryB = await children.addEntry(b.ctx, kidB.id, { kind: "note", title: "Privé", occurredOn: "2024-01-01" });
    await expect(
      children.addEntry(a.ctx, kidB.id, { kind: "note", title: "Intrus", occurredOn: "2024-01-01" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(children.deleteEntry(a.ctx, entryB.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await children.listEntries(a.ctx, kidB.id)).toHaveLength(0);
    expect(await children.listEntries(b.ctx, kidB.id)).toHaveLength(1);
  });

  it("la base refuse une entrée qui relie un foyer à l'enfant d'un autre", async () => {
    const kidB = await children.createChild(b.ctx, { firstName: "Enfant B", birthDate: "2022-01-01" });
    await expect(
      adminPool.query(
        `insert into child_entry (household_id, child_id, kind, title, occurred_on) values ($1, $2, 'note', 'x', '2024-01-01')`,
        [a.ctx.householdId, kidB.id],
      ),
    ).rejects.toThrow(/child_entry_child_fk/);
  });
});
