import "server-only";
import { and, asc, eq, isNotNull, isNull } from "drizzle-orm";
import { householdMember } from "@/modules/households/schema";
import type { Tx } from "@/server/db/tenant";
import { shoppingCategoryMemory, shoppingItem, shoppingList } from "./schema";

export function listLists(tx: Tx, householdId: string) {
  return tx
    .select()
    .from(shoppingList)
    .where(and(eq(shoppingList.householdId, householdId), isNull(shoppingList.archivedAt)))
    .orderBy(asc(shoppingList.createdAt));
}

export async function findList(tx: Tx, householdId: string, id: string) {
  const [row] = await tx
    .select()
    .from(shoppingList)
    .where(and(eq(shoppingList.householdId, householdId), eq(shoppingList.id, id)));
  return row;
}

export async function insertList(tx: Tx, householdId: string, name: string) {
  const [row] = await tx.insert(shoppingList).values({ householdId, name }).returning();
  return row!;
}

export async function deleteList(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(shoppingList)
    .where(and(eq(shoppingList.householdId, householdId), eq(shoppingList.id, id)))
    .returning({ id: shoppingList.id });
  return rows.length > 0;
}

export function listItems(tx: Tx, householdId: string, listId: string) {
  return tx
    .select({
      id: shoppingItem.id,
      name: shoppingItem.name,
      quantity: shoppingItem.quantity,
      unit: shoppingItem.unit,
      category: shoppingItem.category,
      fromMealPlan: shoppingItem.fromMealPlan,
      checkedAt: shoppingItem.checkedAt,
      checkedByName: householdMember.displayName,
    })
    .from(shoppingItem)
    .leftJoin(householdMember, eq(householdMember.id, shoppingItem.checkedByMemberId))
    .where(and(eq(shoppingItem.householdId, householdId), eq(shoppingItem.listId, listId)))
    .orderBy(asc(shoppingItem.createdAt));
}

export type ItemValues = {
  name: string;
  quantity: number | null;
  unit: string | null;
  category: string;
  fromMealPlan?: boolean;
};

export async function insertItems(tx: Tx, householdId: string, listId: string, items: ItemValues[]) {
  if (items.length === 0) return [];
  return tx
    .insert(shoppingItem)
    .values(items.map((item) => ({ householdId, listId, ...item })))
    .returning();
}

export async function findItem(tx: Tx, householdId: string, id: string) {
  const [row] = await tx
    .select()
    .from(shoppingItem)
    .where(and(eq(shoppingItem.householdId, householdId), eq(shoppingItem.id, id)));
  return row;
}

export async function updateItem(
  tx: Tx,
  householdId: string,
  id: string,
  values: Pick<ItemValues, "name" | "quantity" | "unit" | "category">,
) {
  const rows = await tx
    .update(shoppingItem)
    .set(values)
    .where(and(eq(shoppingItem.householdId, householdId), eq(shoppingItem.id, id)))
    .returning({ listId: shoppingItem.listId });
  return rows[0]?.listId;
}

/** Rayons corrigés par le foyer, par nom simplifié. */
export function listCategoryMemory(tx: Tx, householdId: string) {
  return tx
    .select({ itemKey: shoppingCategoryMemory.itemKey, category: shoppingCategoryMemory.category })
    .from(shoppingCategoryMemory)
    .where(eq(shoppingCategoryMemory.householdId, householdId));
}

export async function rememberCategory(tx: Tx, householdId: string, itemKey: string, category: string) {
  await tx
    .insert(shoppingCategoryMemory)
    .values({ householdId, itemKey, category })
    .onConflictDoUpdate({
      target: [shoppingCategoryMemory.householdId, shoppingCategoryMemory.itemKey],
      set: { category, updatedAt: new Date() },
    });
}

/** Coche ou décoche en une seule mise à jour (pas de lecture préalable : sûr si deux parents agissent en même temps). */
export async function setChecked(tx: Tx, householdId: string, id: string, memberId: string, checked: boolean) {
  const rows = await tx
    .update(shoppingItem)
    .set(checked ? { checkedAt: new Date(), checkedByMemberId: memberId } : { checkedAt: null, checkedByMemberId: null })
    .where(and(eq(shoppingItem.householdId, householdId), eq(shoppingItem.id, id)))
    .returning({ listId: shoppingItem.listId });
  return rows[0]?.listId;
}

export async function deleteItem(tx: Tx, householdId: string, id: string) {
  const rows = await tx
    .delete(shoppingItem)
    .where(and(eq(shoppingItem.householdId, householdId), eq(shoppingItem.id, id)))
    .returning({ listId: shoppingItem.listId });
  return rows[0]?.listId;
}

export async function deleteCheckedItems(tx: Tx, householdId: string, listId: string) {
  const rows = await tx
    .delete(shoppingItem)
    .where(
      and(eq(shoppingItem.householdId, householdId), eq(shoppingItem.listId, listId), isNotNull(shoppingItem.checkedAt)),
    )
    .returning({ id: shoppingItem.id });
  return rows.length;
}
