import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { householdMember } from "@/modules/households/schema";
import type { Tx } from "@/server/db/tenant";
import { child, childEntry, type ChildEntryKind } from "./schema";

export function listChildren(tx: Tx, householdId: string) {
  return tx
    .select()
    .from(child)
    .where(eq(child.householdId, householdId))
    .orderBy(asc(child.birthDate));
}

export async function findChild(tx: Tx, householdId: string, id: string) {
  const [row] = await tx.select().from(child).where(and(eq(child.householdId, householdId), eq(child.id, id)));
  return row;
}

export async function insertChild(
  tx: Tx,
  values: { householdId: string; firstName: string; birthDate: string; notes: string | null },
) {
  const [row] = await tx.insert(child).values(values).returning();
  return row!;
}

export async function updateChild(
  tx: Tx,
  householdId: string,
  id: string,
  values: { firstName: string; birthDate: string; notes: string | null },
) {
  const rows = await tx
    .update(child)
    .set(values)
    .where(and(eq(child.householdId, householdId), eq(child.id, id)))
    .returning({ id: child.id });
  return rows.length > 0;
}

export async function deleteChild(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(child)
    .where(and(eq(child.householdId, householdId), eq(child.id, id)))
    .returning({ id: child.id });
  return rows.length > 0;
}

export function listEntries(tx: Tx, householdId: string, childId: string) {
  return tx
    .select({
      id: childEntry.id,
      kind: childEntry.kind,
      title: childEntry.title,
      body: childEntry.body,
      occurredOn: childEntry.occurredOn,
      authorName: householdMember.displayName,
    })
    .from(childEntry)
    .leftJoin(householdMember, eq(householdMember.id, childEntry.authorMemberId))
    .where(and(eq(childEntry.householdId, householdId), eq(childEntry.childId, childId)))
    .orderBy(desc(childEntry.occurredOn), desc(childEntry.createdAt));
}

export async function insertEntry(
  tx: Tx,
  values: {
    householdId: string;
    childId: string;
    kind: ChildEntryKind;
    title: string;
    body: string | null;
    occurredOn: string;
    authorMemberId: string;
  },
) {
  const [row] = await tx.insert(childEntry).values(values).returning();
  return row!;
}

export async function deleteEntry(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(childEntry)
    .where(and(eq(childEntry.householdId, householdId), eq(childEntry.id, id)))
    .returning({ id: childEntry.id });
  return rows.length > 0;
}
