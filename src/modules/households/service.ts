import "server-only";
import { randomUUID } from "node:crypto";
import { generateToken, hashToken } from "@/lib/tokens";
import { AppError, conflict, forbidden, notFound } from "@/server/errors";
import { assertCan } from "@/server/permissions";
import { withHousehold, withUser } from "@/server/db/tenant";
import type { HouseholdContext, SessionUser } from "@/server/context-types";
import * as repo from "./repository";
import {
  createHouseholdSchema,
  createInvitationSchema,
  idSchema,
  invitationTokenSchema,
  renameHouseholdSchema,
  homeColorSchema,
  type CreateHouseholdInput,
  type CreateInvitationInput,
} from "./validation";

export const INVITATION_TTL_DAYS = 7;

/* ---------- Foyers ---------- */

export async function listMyHouseholds(userId: string) {
  return withUser(userId, (tx) => repo.findMembershipsOfUser(tx, userId));
}

/** Crée un foyer dont l'utilisateur devient le propriétaire (`owner`). */
export async function createHousehold(currentUser: SessionUser, input: CreateHouseholdInput) {
  const data = createHouseholdSchema.parse(input);
  const householdId = randomUUID();
  return withHousehold({ householdId, userId: currentUser.id }, async (tx) => {
    const created = await repo.insertHousehold(tx, { id: householdId, ...data });
    const owner = await repo.insertMember(tx, {
      householdId,
      userId: currentUser.id,
      role: "owner",
      displayName: currentUser.name,
    });
    return { household: created, member: owner };
  });
}

export async function renameHousehold(ctx: HouseholdContext, input: { name: string }) {
  assertCan(ctx.role, "household.update");
  const { name } = renameHouseholdSchema.parse(input);
  await withHousehold(ctx, (tx) => repo.updateHouseholdName(tx, ctx.householdId, name));
}

/** V2 : couleur du bandeau de l'accueil, la même pour tout le foyer. */
export async function setHomeColor(ctx: HouseholdContext, input: { color: string }) {
  assertCan(ctx.role, "household.update");
  const color = homeColorSchema.parse(input.color);
  await withHousehold(ctx, (tx) => repo.updateHouseholdHomeColor(tx, ctx.householdId, color));
}

/* ---------- Membres ---------- */

export async function listMembers(ctx: HouseholdContext) {
  assertCan(ctx.role, "content.read");
  return withHousehold(ctx, (tx) => repo.listMembers(tx, ctx.householdId));
}

export async function removeMember(ctx: HouseholdContext, memberId: string) {
  assertCan(ctx.role, "members.remove");
  const id = idSchema.parse(memberId);
  if (id === ctx.memberId) throw forbidden("Vous ne pouvez pas vous retirer vous-même du foyer.");
  await withHousehold(ctx, async (tx) => {
    const member = await repo.findMember(tx, ctx.householdId, id);
    if (!member) throw notFound("Membre introuvable.");
    if (member.role === "owner") throw forbidden("Le propriétaire du foyer ne peut pas être retiré.");
    await repo.deleteMember(tx, ctx.householdId, id);
  });
}

/* ---------- Invitations ---------- */

/**
 * Crée une invitation pour le second parent. Renvoie le jeton EN CLAIR une seule fois :
 * il sert à construire le lien à transmettre, et seule son empreinte est conservée.
 */
export async function createInvitation(ctx: HouseholdContext, input: CreateInvitationInput) {
  assertCan(ctx.role, "members.invite");
  const { email } = createInvitationSchema.parse(input);
  const token = generateToken();
  const invitation = await withHousehold(ctx, async (tx) => {
    if (await repo.isEmailMember(tx, ctx.householdId, email)) {
      throw conflict("Cette personne fait déjà partie du foyer.");
    }
    // Une seule invitation ouverte par adresse : la précédente est annulée.
    await repo.revokeOpenInvitationsForEmail(tx, ctx.householdId, email);
    return repo.insertInvitation(tx, {
      householdId: ctx.householdId,
      email,
      role: "parent",
      tokenHash: hashToken(token),
      invitedByMemberId: ctx.memberId,
      expiresAt: new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000),
    });
  });
  return { invitation, token };
}

export async function listOpenInvitations(ctx: HouseholdContext) {
  // Les liens d'invitation ne concernent que le propriétaire (seul à pouvoir inviter).
  assertCan(ctx.role, "members.invite");
  return withHousehold(ctx, (tx) => repo.listOpenInvitations(tx, ctx.householdId));
}

export async function revokeInvitation(ctx: HouseholdContext, invitationId: string) {
  assertCan(ctx.role, "members.invite");
  const id = idSchema.parse(invitationId);
  const done = await withHousehold(ctx, (tx) => repo.revokeInvitation(tx, ctx.householdId, id));
  if (!done) throw notFound("Invitation introuvable ou déjà utilisée.");
}

export type InvitationPreview =
  | { status: "valid"; householdName: string; email: string }
  | { status: "expired" | "used" | "revoked" | "not_found" };

/** Ce que voit la personne invitée en ouvrant le lien, avant d'accepter. */
export async function previewInvitation(token: string): Promise<InvitationPreview> {
  const parsed = invitationTokenSchema.safeParse(token);
  if (!parsed.success) return { status: "not_found" };
  // Aucun utilisateur ni foyer actif : seule la fonction SQL dédiée peut lire l'invitation.
  const found = await withUser("", (tx) => repo.findInvitationByTokenHash(tx, hashToken(parsed.data)));
  if (!found) return { status: "not_found" };
  if (found.revokedAt) return { status: "revoked" };
  if (found.acceptedAt) return { status: "used" };
  if (found.expiresAt.getTime() <= Date.now()) return { status: "expired" };
  return { status: "valid", householdName: found.householdName, email: found.email };
}

/**
 * Accepte une invitation : l'utilisateur connecté rejoint le foyer.
 * Conditions : jeton valide, non expiré, non utilisé, et même adresse email que l'invitation.
 */
export async function acceptInvitation(currentUser: SessionUser, token: string) {
  const parsed = invitationTokenSchema.safeParse(token);
  const invalid = new AppError("INVITATION_INVALID", "Ce lien d'invitation n'est plus valable.");
  if (!parsed.success) throw invalid;
  const found = await withUser(currentUser.id, (tx) =>
    repo.findInvitationByTokenHash(tx, hashToken(parsed.data)),
  );
  if (!found || found.revokedAt || found.acceptedAt || found.expiresAt.getTime() <= Date.now()) {
    throw invalid;
  }
  if (found.email.toLowerCase() !== currentUser.email.toLowerCase()) {
    throw forbidden(
      `Cette invitation a été envoyée à ${found.email}. Connectez-vous avec cette adresse pour l'accepter.`,
    );
  }
  const joined = await withHousehold({ householdId: found.householdId, userId: currentUser.id }, async (tx) => {
    const alreadyMember = (await repo.findMembershipsOfUser(tx, currentUser.id)).some(
      (m) => m.householdId === found.householdId,
    );
    if (alreadyMember) throw conflict("Vous faites déjà partie de ce foyer.");
    const claimed = await repo.claimInvitation(tx, found.householdId, found.id, currentUser.id);
    if (!claimed) throw invalid;
    const member = await repo.insertMember(tx, {
      householdId: found.householdId,
      userId: currentUser.id,
      role: found.role,
      displayName: currentUser.name,
    });
    return { householdId: found.householdId, member };
  });
  await removeSoloHouseholds(currentUser.id);
  return joined;
}

/**
 * Quand une personne appartient à plusieurs foyers, supprime ceux où elle est seule
 * (typiquement le foyer créé à l'inscription avant d'accepter une invitation).
 * L'app affiche toujours le plus ancien foyer : sans ce ménage, la personne invitée
 * resterait bloquée dans son foyer vide. Un foyer partagé avec quelqu'un n'est jamais touché,
 * et si tous ses foyers sont « solo », rien n'est supprimé.
 */
export async function removeSoloHouseholds(userId: string) {
  const memberships = await listMyHouseholds(userId);
  if (memberships.length < 2) return [];
  const solo: string[] = [];
  for (const m of memberships) {
    const members = await withHousehold({ householdId: m.householdId, userId }, (tx) =>
      repo.listMembers(tx, m.householdId),
    );
    if (members.length === 1 && members[0]?.userId === userId && m.role === "owner") solo.push(m.householdId);
  }
  if (solo.length === memberships.length) return [];
  for (const householdId of solo) {
    await withHousehold({ householdId, userId }, (tx) => repo.deleteHousehold(tx, householdId));
  }
  return solo;
}
