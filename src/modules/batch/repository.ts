import "server-only";
import { and, asc, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { child } from "@/modules/children/schema";
import type { Tx } from "@/server/db/tenant";
import { batchLot, batchLotChild, type BatchStorage } from "./schema";

export async function listLots(tx: Tx, householdId: string) {
  const lots = await tx
    .select()
    .from(batchLot)
    .where(eq(batchLot.householdId, householdId))
    .orderBy(asc(batchLot.preparedOn), asc(batchLot.createdAt));
  if (lots.length === 0) return [];
  const links = await tx
    .select({ lotId: batchLotChild.lotId, id: child.id, name: child.firstName })
    .from(batchLotChild)
    .innerJoin(child, eq(child.id, batchLotChild.childId))
    .where(and(eq(batchLotChild.householdId, householdId), inArray(batchLotChild.lotId, lots.map((l) => l.id))))
    .orderBy(asc(child.firstName));
  return lots.map((lot) => ({
    ...lot,
    children: links.filter((l) => l.lotId === lot.id).map(({ id, name }) => ({ id, name })),
  }));
}

export async function findLot(tx: Tx, householdId: string, id: string) {
  const [row] = await tx.select().from(batchLot).where(and(eq(batchLot.householdId, householdId), eq(batchLot.id, id)));
  if (!row) return undefined;
  const kids = await tx
    .select({ id: batchLotChild.childId })
    .from(batchLotChild)
    .where(and(eq(batchLotChild.householdId, householdId), eq(batchLotChild.lotId, id)));
  return { ...row, childIds: kids.map((k) => k.id) };
}

export type LotValues = {
  recipeId: string | null;
  label: string;
  moment: "meal" | "snack";
  storage: BatchStorage;
  preparedOn: string;
  portionsMade: number;
  portionSize: number | null;
  portionUnit: string | null;
  notes: string | null;
};

export async function insertLot(tx: Tx, householdId: string, values: LotValues, childIds: readonly string[]) {
  const [row] = await tx
    .insert(batchLot)
    .values({ householdId, ...values, portionsLeft: values.portionsMade })
    .returning();
  if (childIds.length > 0) {
    await tx.insert(batchLotChild).values([...new Set(childIds)].map((childId) => ({ householdId, lotId: row!.id, childId })));
  }
  return row!;
}

/** Enlève une portion, seulement s'il en reste (jamais en dessous de 0, même avec deux clics simultanés). */
export async function takePortion(tx: Tx, householdId: string, id: string) {
  const [row] = await tx
    .update(batchLot)
    .set({ portionsLeft: sql`${batchLot.portionsLeft} - 1` })
    .where(and(eq(batchLot.householdId, householdId), eq(batchLot.id, id), gt(batchLot.portionsLeft, 0)))
    .returning();
  return row;
}

/** Remet une portion (clic par erreur), sans dépasser le nombre préparé. */
export async function givePortionBack(tx: Tx, householdId: string, id: string) {
  const [row] = await tx
    .update(batchLot)
    .set({ portionsLeft: sql`${batchLot.portionsLeft} + 1` })
    .where(
      and(eq(batchLot.householdId, householdId), eq(batchLot.id, id), lt(batchLot.portionsLeft, batchLot.portionsMade)),
    )
    .returning();
  return row;
}

export async function setStorage(tx: Tx, householdId: string, id: string, storage: BatchStorage) {
  const rows = await tx
    .update(batchLot)
    .set({ storage })
    .where(and(eq(batchLot.householdId, householdId), eq(batchLot.id, id)))
    .returning({ id: batchLot.id });
  return rows.length > 0;
}

export async function deleteLot(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(batchLot)
    .where(and(eq(batchLot.householdId, householdId), eq(batchLot.id, id)))
    .returning({ id: batchLot.id });
  return rows.length > 0;
}

export async function deleteFinishedLots(tx: Tx, householdId: string) {
  const rows = await tx
    .delete(batchLot)
    .where(and(eq(batchLot.householdId, householdId), eq(batchLot.portionsLeft, 0)))
    .returning({ id: batchLot.id });
  return rows.length;
}
