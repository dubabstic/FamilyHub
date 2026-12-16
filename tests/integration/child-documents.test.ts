import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));

import * as docs from "@/modules/child-documents/service";
import * as children from "@/modules/children/service";
import * as households from "@/modules/households/service";
import type { HouseholdContext } from "@/server/context-types";
import { closeDb } from "@/server/db/client";
import { adminPool, resetDatabase } from "../support/db";
import { addParent, createFamily, type Family } from "../support/families";

let a: Family;
let b: Family;
let kidA: string;

/** JPEG minimal avec un bloc EXIF contenant des coordonnées GPS. */
const photo = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x0a]),
  Buffer.from("GPS50.8N", "latin1"),
  Buffer.from([0xff, 0xda, 0x00, 0x04, 0x00, 0x01]),
  Buffer.from("carte-isi-plus-pixels", "latin1"),
  Buffer.from([0xff, 0xd9]),
]);
const meta = { title: "Carte ISI+ recto", category: "identity" as const };

beforeEach(async () => {
  await resetDatabase();
  a = await createFamily("A");
  b = await createFamily("B");
  kidA = (await children.createChild(a.ctx, { firstName: "Léa", birthDate: "2023-05-10" })).id;
});
afterAll(async () => {
  await closeDb();
  await adminPool.end();
});

describe("documents de l'enfant", () => {
  it("ajouter, lister, ouvrir : le fichier est rendu nettoyé, et stocké chiffré en base", async () => {
    const { id } = await docs.addDocument(a.ctx, kidA, { ...meta, expiresOn: "2030-01-31" }, photo);
    const list = await docs.listDocuments(a.ctx, kidA);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ title: "Carte ISI+ recto", category: "identity", mimeType: "image/jpeg", expiresOn: "2030-01-31", uploadedBy: "A" });
    expect(list[0]).not.toHaveProperty("content");

    const opened = await docs.readDocument(a.ctx, id, "view");
    expect(opened.bytes.includes(Buffer.from("carte-isi-plus-pixels"))).toBe(true);
    expect(opened.bytes.includes(Buffer.from("GPS"))).toBe(false);

    const { rows } = await adminPool.query<{ content: Buffer; title: string }>(
      "select content, title from child_document where id = $1",
      [id],
    );
    expect(rows[0]!.content.includes(Buffer.from("carte-isi-plus"))).toBe(false);
  });

  it("le second parent voit et ajoute aussi", async () => {
    const parent = await addParent(a, "Marie");
    await docs.addDocument(parent.ctx, kidA, { title: "Vignettes mutuelle", category: "insurance" }, Buffer.from("%PDF-1.7 vignettes"));
    expect((await docs.listDocuments(a.ctx, kidA)).map((d) => d.title)).toEqual(["Vignettes mutuelle"]);
  });

  it("un accompagnant (nounou, grand-parent) ne voit rien et ne peut rien ajouter", async () => {
    const { id } = await docs.addDocument(a.ctx, kidA, meta, photo);
    const caregiver: HouseholdContext = { ...a.ctx, role: "caregiver" };
    await expect(docs.listDocuments(caregiver, kidA)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(docs.readDocument(caregiver, id, "view")).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(docs.getDocumentMeta(caregiver, id)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(docs.listAccessLog(caregiver, kidA)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(docs.addDocument(caregiver, kidA, meta, photo)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(docs.deleteDocument(caregiver, id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("une autre famille ne peut ni voir, ni ouvrir, ni supprimer, ni ajouter chez un enfant qui n'est pas le sien", async () => {
    const { id } = await docs.addDocument(a.ctx, kidA, meta, photo);
    expect(await docs.listDocuments(b.ctx, kidA)).toEqual([]);
    expect(await docs.listAccessLog(b.ctx, kidA)).toEqual([]);
    await expect(docs.readDocument(b.ctx, id, "view")).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(docs.getDocumentMeta(b.ctx, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(docs.deleteDocument(b.ctx, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(docs.addDocument(b.ctx, kidA, meta, photo)).rejects.toMatchObject({ code: "NOT_FOUND" });
    // Même une requête SANS filtre, depuis le foyer B, ne voit rien : c'est la base (RLS) qui bloque.
    const app = new (await import("pg")).Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
    const client = await app.connect();
    try {
      await client.query("begin");
      await client.query("select set_config('app.household_id', $1, true)", [b.ctx.householdId]);
      const seen = await client.query("select id from child_document union all select id from child_document_access");
      expect(seen.rows).toEqual([]);
      await client.query("rollback");
    } finally {
      client.release();
      await app.end();
    }
  });

  it("un fichier recopié vers le foyer B en base reste illisible", async () => {
    const { id } = await docs.addDocument(a.ctx, kidA, meta, photo);
    const kidB = (await children.createChild(b.ctx, { firstName: "Tom", birthDate: "2022-01-01" })).id;
    await adminPool.query(
      `insert into child_document (household_id, child_id, title, category, mime_type, size_bytes, key_version, iv, content)
       select $1, $2, title, category, mime_type, size_bytes, key_version, iv, content from child_document where id = $3`,
      [b.ctx.householdId, kidB, id],
    );
    const [copy] = await docs.listDocuments(b.ctx, kidB);
    await expect(docs.readDocument(b.ctx, copy!.id, "view")).rejects.toThrow();
  });

  it("refuse les formats non autorisés et les fichiers trop lourds", async () => {
    await expect(docs.addDocument(a.ctx, kidA, meta, Buffer.from("MZ programme"))).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(
      docs.addDocument(a.ctx, kidA, meta, Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(10 * 1024 * 1024 + 1)])),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(docs.addDocument(a.ctx, kidA, { ...meta, title: " " }, photo)).rejects.toThrow();
    expect(await docs.listDocuments(a.ctx, kidA)).toEqual([]);
  });

  it("journal : ajout, ouverture, téléchargement, suppression, du plus récent au plus ancien", async () => {
    const { id } = await docs.addDocument(a.ctx, kidA, meta, photo);
    await docs.readDocument(a.ctx, id, "view");
    await docs.readDocument(a.ctx, id, "download");
    await docs.deleteDocument(a.ctx, id);
    const log = await docs.listAccessLog(a.ctx, kidA);
    expect(log.map((l) => l.action)).toEqual(["delete", "download", "view", "upload"]);
    expect(log.every((l) => l.documentTitle === "Carte ISI+ recto" && l.memberName === "A")).toBe(true);
    expect(await docs.listDocuments(a.ctx, kidA)).toEqual([]);
    const { rows } = await adminPool.query("select count(*)::int as n from child_document");
    expect(rows[0].n).toBe(0);
  });

  it("le journal ne peut pas être modifié ni effacé par l'application", async () => {
    await docs.addDocument(a.ctx, kidA, meta, photo);
    const app = new (await import("pg")).Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
    try {
      await expect(app.query("update child_document_access set action = 'view'")).rejects.toThrow(/permission/);
      await expect(app.query("delete from child_document_access")).rejects.toThrow(/permission/);
    } finally {
      await app.end();
    }
  });

  it("supprimer l'enfant efface ses documents et son journal", async () => {
    await docs.addDocument(a.ctx, kidA, meta, photo);
    await children.deleteChild(a.ctx, kidA);
    const { rows } = await adminPool.query(
      "select (select count(*) from child_document)::int as d, (select count(*) from child_document_access)::int as l",
    );
    expect(rows[0]).toEqual({ d: 0, l: 0 });
  });

  it("si l'auteur quitte le foyer, le document reste (auteur effacé)", async () => {
    const parent = await addParent(a, "Marie");
    await docs.addDocument(parent.ctx, kidA, meta, photo);
    await households.removeMember(a.ctx, parent.ctx.memberId);
    const [doc] = await docs.listDocuments(a.ctx, kidA);
    expect(doc!.uploadedBy).toBeNull();
  });
});
