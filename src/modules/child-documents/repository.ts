import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { householdMember } from "@/modules/households/schema";
import type { Tx } from "@/server/db/tenant";
import { childDocument, childDocumentAccess, type ChildDocumentAction, type ChildDocumentCategory } from "./schema";

/** Liste SANS le contenu des fichiers. */
export function listDocuments(tx: Tx, householdId: string, childId: string) {
  return tx
    .select({
      id: childDocument.id,
      title: childDocument.title,
      category: childDocument.category,
      mimeType: childDocument.mimeType,
      sizeBytes: childDocument.sizeBytes,
      expiresOn: childDocument.expiresOn,
      createdAt: childDocument.createdAt,
      uploadedBy: householdMember.displayName,
    })
    .from(childDocument)
    .leftJoin(householdMember, eq(householdMember.id, childDocument.uploadedByMemberId))
    .where(and(eq(childDocument.householdId, householdId), eq(childDocument.childId, childId)))
    .orderBy(desc(childDocument.createdAt));
}

export async function findDocumentMeta(tx: Tx, householdId: string, id: string) {
  const [row] = await tx
    .select({
      id: childDocument.id,
      childId: childDocument.childId,
      title: childDocument.title,
      category: childDocument.category,
      mimeType: childDocument.mimeType,
      sizeBytes: childDocument.sizeBytes,
      expiresOn: childDocument.expiresOn,
      createdAt: childDocument.createdAt,
    })
    .from(childDocument)
    .where(and(eq(childDocument.householdId, householdId), eq(childDocument.id, id)));
  return row;
}

export async function findDocumentWithContent(tx: Tx, householdId: string, id: string) {
  const [row] = await tx
    .select()
    .from(childDocument)
    .where(and(eq(childDocument.householdId, householdId), eq(childDocument.id, id)));
  return row;
}

export async function insertDocument(
  tx: Tx,
  values: {
    id: string;
    householdId: string;
    childId: string;
    title: string;
    category: ChildDocumentCategory;
    mimeType: string;
    sizeBytes: number;
    expiresOn: string | null;
    uploadedByMemberId: string;
    keyVersion: number;
    iv: Buffer;
    content: Buffer;
  },
) {
  await tx.insert(childDocument).values(values);
}

export async function deleteDocument(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(childDocument)
    .where(and(eq(childDocument.householdId, householdId), eq(childDocument.id, id)))
    .returning({ id: childDocument.id, childId: childDocument.childId, title: childDocument.title });
  return rows[0];
}

export async function logAccess(
  tx: Tx,
  values: { householdId: string; childId: string; documentTitle: string; action: ChildDocumentAction; memberId: string },
) {
  await tx.insert(childDocumentAccess).values(values);
}

export function listAccess(tx: Tx, householdId: string, childId: string, limit: number) {
  return tx
    .select({
      id: childDocumentAccess.id,
      documentTitle: childDocumentAccess.documentTitle,
      action: childDocumentAccess.action,
      at: childDocumentAccess.at,
      memberName: householdMember.displayName,
    })
    .from(childDocumentAccess)
    .leftJoin(householdMember, eq(householdMember.id, childDocumentAccess.memberId))
    .where(and(eq(childDocumentAccess.householdId, householdId), eq(childDocumentAccess.childId, childId)))
    .orderBy(desc(childDocumentAccess.at))
    .limit(limit);
}
