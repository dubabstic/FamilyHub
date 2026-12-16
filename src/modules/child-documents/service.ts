import "server-only";
import { randomUUID } from "node:crypto";
import * as childrenRepo from "@/modules/children/repository";
import { idSchema } from "@/lib/validation";
import type { HouseholdContext } from "@/server/context-types";
import { withHousehold } from "@/server/db/tenant";
import { AppError, notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import { decryptDocument, documentsEnabled, encryptDocument } from "./crypto";
import { checkDocumentFile } from "./file-check";
import * as repo from "./repository";
import { documentMetaSchema, type DocumentMetaInput } from "./validation";

/**
 * Documents privés des enfants.
 * Règles : parents seulement (jamais les accompagnants), foyer actif seulement (RLS),
 * fichiers chiffrés, chaque ajout / ouverture / téléchargement / suppression inscrit au journal.
 * Le mot de passe redemandé (coffre) est vérifié par l'appelant : voir ./unlock.ts.
 */
function assertEnabled() {
  if (!documentsEnabled()) {
    throw new AppError("FORBIDDEN", "Les documents ne sont pas encore activés (clé de chiffrement manquante).");
  }
}

export async function listDocuments(ctx: HouseholdContext, childId: string) {
  assertCan(ctx.role, "documents.read");
  const id = idSchema.parse(childId);
  return withHousehold(ctx, (tx) => repo.listDocuments(tx, ctx.householdId, id));
}

export async function listAccessLog(ctx: HouseholdContext, childId: string, limit = 20) {
  assertCan(ctx.role, "documents.read");
  const id = idSchema.parse(childId);
  return withHousehold(ctx, (tx) => repo.listAccess(tx, ctx.householdId, id, limit));
}

export async function getDocumentMeta(ctx: HouseholdContext, documentId: string) {
  assertCan(ctx.role, "documents.read");
  const id = idSchema.safeParse(documentId);
  if (!id.success) throw notFound("Document introuvable.");
  const found = await withHousehold(ctx, (tx) => repo.findDocumentMeta(tx, ctx.householdId, id.data));
  if (!found) throw notFound("Document introuvable.");
  return found;
}

export async function addDocument(ctx: HouseholdContext, childId: string, input: DocumentMetaInput, file: Buffer) {
  assertCan(ctx.role, "documents.write");
  assertEnabled();
  const id = idSchema.parse(childId);
  const meta = documentMetaSchema.parse(input);
  const checked = checkDocumentFile(file);
  if (!checked.ok) throw new AppError("VALIDATION", checked.message);
  const documentId = randomUUID();
  const encrypted = encryptDocument(checked.bytes, ctx.householdId, documentId);
  return withHousehold(ctx, async (tx) => {
    if (!(await childrenRepo.findChild(tx, ctx.householdId, id))) throw notFound("Enfant introuvable.");
    await repo.insertDocument(tx, {
      id: documentId,
      householdId: ctx.householdId,
      childId: id,
      ...meta,
      mimeType: checked.mimeType,
      sizeBytes: checked.bytes.length,
      uploadedByMemberId: ctx.memberId,
      ...encrypted,
    });
    await repo.logAccess(tx, {
      householdId: ctx.householdId,
      childId: id,
      documentTitle: meta.title,
      action: "upload",
      memberId: ctx.memberId,
    });
    return { id: documentId };
  });
}

/** Déchiffre un document et l'inscrit au journal (ouverture ou téléchargement). */
export async function readDocument(ctx: HouseholdContext, documentId: string, action: "view" | "download") {
  assertCan(ctx.role, "documents.read");
  assertEnabled();
  const id = idSchema.safeParse(documentId);
  if (!id.success) throw notFound("Document introuvable.");
  return withHousehold(ctx, async (tx) => {
    const row = await repo.findDocumentWithContent(tx, ctx.householdId, id.data);
    if (!row) throw notFound("Document introuvable.");
    const bytes = decryptDocument(row, ctx.householdId, row.id);
    await repo.logAccess(tx, {
      householdId: ctx.householdId,
      childId: row.childId,
      documentTitle: row.title,
      action,
      memberId: ctx.memberId,
    });
    return { title: row.title, mimeType: row.mimeType, bytes };
  });
}

export async function deleteDocument(ctx: HouseholdContext, documentId: string) {
  assertCan(ctx.role, "documents.write");
  const id = idSchema.parse(documentId);
  return withHousehold(ctx, async (tx) => {
    const removed = await repo.deleteDocument(tx, ctx.householdId, id);
    if (!removed) throw notFound("Document introuvable.");
    await repo.logAccess(tx, {
      householdId: ctx.householdId,
      childId: removed.childId,
      documentTitle: removed.title,
      action: "delete",
      memberId: ctx.memberId,
    });
    return { childId: removed.childId };
  });
}
