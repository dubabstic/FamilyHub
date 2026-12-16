import "server-only";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { user } from "@/server/auth/schema";
import type { Tx } from "@/server/db/tenant";
import { household, householdInvitation, householdMember, type HouseholdRole } from "./schema";

/*
 * Requêtes du module foyers. Chaque fonction reçoit une transaction ouverte par
 * withHousehold / withUser : RLS limite déjà les lignes au foyer actif, et les filtres
 * explicites ci-dessous en sont la première protection.
 */

export async function findMembershipsOfUser(tx: Tx, userId: string) {
  return tx
    .select({
      memberId: householdMember.id,
      householdId: household.id,
      householdName: household.name,
      timezone: household.timezone,
      homeColor: household.homeColor,
      role: householdMember.role,
      displayName: householdMember.displayName,
    })
    .from(householdMember)
    .innerJoin(household, eq(household.id, householdMember.householdId))
    .where(eq(householdMember.userId, userId))
    .orderBy(asc(householdMember.createdAt));
}

export async function insertHousehold(tx: Tx, values: { id: string; name: string; timezone: string }) {
  const [row] = await tx.insert(household).values(values).returning();
  return row!;
}

/** Supprime un foyer ; ses données (membres, agenda, repas…) partent avec lui (ON DELETE CASCADE). */
export async function deleteHousehold(tx: Tx, householdId: string) {
  await tx.delete(household).where(eq(household.id, householdId));
}

export async function updateHouseholdName(tx: Tx, householdId: string, name: string) {
  await tx.update(household).set({ name }).where(eq(household.id, householdId));
}

export async function updateHouseholdHomeColor(tx: Tx, householdId: string, homeColor: string) {
  await tx.update(household).set({ homeColor }).where(eq(household.id, householdId));
}

export async function insertMember(
  tx: Tx,
  values: { householdId: string; userId: string; role: HouseholdRole; displayName: string },
) {
  const [row] = await tx.insert(householdMember).values(values).returning();
  return row!;
}

export async function listMembers(tx: Tx, householdId: string) {
  return tx
    .select({
      id: householdMember.id,
      userId: householdMember.userId,
      role: householdMember.role,
      displayName: householdMember.displayName,
      email: user.email,
      joinedAt: householdMember.createdAt,
    })
    .from(householdMember)
    .innerJoin(user, eq(user.id, householdMember.userId))
    .where(eq(householdMember.householdId, householdId))
    .orderBy(asc(householdMember.createdAt));
}

export async function findMember(tx: Tx, householdId: string, memberId: string) {
  const [row] = await tx
    .select()
    .from(householdMember)
    .where(and(eq(householdMember.householdId, householdId), eq(householdMember.id, memberId)));
  return row;
}

export async function deleteMember(tx: Tx, householdId: string, memberId: string) {
  await tx
    .delete(householdMember)
    .where(and(eq(householdMember.householdId, householdId), eq(householdMember.id, memberId)));
}

export async function isEmailMember(tx: Tx, householdId: string, email: string) {
  const [row] = await tx
    .select({ id: householdMember.id })
    .from(householdMember)
    .innerJoin(user, eq(user.id, householdMember.userId))
    .where(and(eq(householdMember.householdId, householdId), sql`lower(${user.email}) = ${email}`));
  return row !== undefined;
}

export async function insertInvitation(
  tx: Tx,
  values: {
    householdId: string;
    email: string;
    role: HouseholdRole;
    tokenHash: string;
    invitedByMemberId: string;
    expiresAt: Date;
  },
) {
  const [row] = await tx.insert(householdInvitation).values(values).returning();
  return row!;
}

/** Invitations ni acceptées ni annulées (les expirées sont incluses et signalées à l'affichage). */
export async function listOpenInvitations(tx: Tx, householdId: string) {
  return tx
    .select({
      id: householdInvitation.id,
      email: householdInvitation.email,
      role: householdInvitation.role,
      expiresAt: householdInvitation.expiresAt,
      createdAt: householdInvitation.createdAt,
    })
    .from(householdInvitation)
    .where(
      and(
        eq(householdInvitation.householdId, householdId),
        isNull(householdInvitation.acceptedAt),
        isNull(householdInvitation.revokedAt),
      ),
    )
    .orderBy(asc(householdInvitation.createdAt));
}

export async function revokeOpenInvitationsForEmail(tx: Tx, householdId: string, email: string) {
  await tx
    .update(householdInvitation)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(householdInvitation.householdId, householdId),
        eq(householdInvitation.email, email),
        isNull(householdInvitation.acceptedAt),
        isNull(householdInvitation.revokedAt),
      ),
    );
}

export async function revokeInvitation(tx: Tx, householdId: string, invitationId: string) {
  const rows = await tx
    .update(householdInvitation)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(householdInvitation.householdId, householdId),
        eq(householdInvitation.id, invitationId),
        isNull(householdInvitation.acceptedAt),
        isNull(householdInvitation.revokedAt),
      ),
    )
    .returning({ id: householdInvitation.id });
  return rows.length > 0;
}

type InvitationLookupRow = {
  id: string;
  household_id: string;
  household_name: string;
  email: string;
  role: HouseholdRole;
  // Drizzle renvoie les dates brutes (texte) pour les requêtes SQL écrites à la main.
  expires_at: string | Date;
  accepted_at: string | Date | null;
  revoked_at: string | Date | null;
};

const toDate = (value: string | Date) => (value instanceof Date ? value : new Date(value));

/** Lecture par empreinte de jeton, hors RLS, via la fonction SQL dédiée (voir drizzle/0001). */
export async function findInvitationByTokenHash(tx: Tx, tokenHash: string) {
  const result = await tx.execute<InvitationLookupRow>(
    sql`select * from familyhub_find_invitation(${tokenHash})`,
  );
  const row = result.rows[0];
  if (!row) return undefined;
  return {
    id: row.id,
    householdId: row.household_id,
    householdName: row.household_name,
    email: row.email,
    role: row.role,
    expiresAt: toDate(row.expires_at),
    acceptedAt: row.accepted_at ? toDate(row.accepted_at) : null,
    revokedAt: row.revoked_at ? toDate(row.revoked_at) : null,
  };
}

/** Marque l'invitation acceptée, seulement si elle est encore ouverte (protection contre le double usage). */
export async function claimInvitation(tx: Tx, householdId: string, invitationId: string, userId: string) {
  const rows = await tx
    .update(householdInvitation)
    .set({ acceptedAt: new Date(), acceptedByUserId: userId })
    .where(
      and(
        eq(householdInvitation.householdId, householdId),
        eq(householdInvitation.id, invitationId),
        isNull(householdInvitation.acceptedAt),
        isNull(householdInvitation.revokedAt),
        sql`${householdInvitation.expiresAt} > now()`,
      ),
    )
    .returning({ id: householdInvitation.id });
  return rows.length > 0;
}
