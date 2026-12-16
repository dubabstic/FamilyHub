import { afterAll, beforeEach, describe, expect, it } from "vitest";
import * as service from "@/modules/households/service";
import type { HouseholdContext, SessionUser } from "@/server/context-types";
import { closeDb } from "@/server/db/client";
import { adminPool, createUser, resetDatabase } from "../support/db";

async function contextFor(user: SessionUser): Promise<HouseholdContext> {
  const [m] = await service.listMyHouseholds(user.id);
  if (!m) throw new Error("aucun foyer");
  return {
    userId: user.id,
    householdId: m.householdId,
    householdName: m.householdName,
    timezone: m.timezone,
    homeColor: m.homeColor as HouseholdContext["homeColor"],
    memberId: m.memberId,
    role: m.role,
    user,
  };
}

beforeEach(resetDatabase);
afterAll(async () => {
  await closeDb();
  await adminPool.end();
});

describe("création d'un foyer", () => {
  it("le créateur devient propriétaire", async () => {
    const alice = await createUser("Alice");
    const { household } = await service.createHousehold(alice, { name: "  Famille Martin  " });
    expect(household.name).toBe("Famille Martin");
    expect(household.timezone).toBe("Europe/Paris");
    const ctx = await contextFor(alice);
    expect(ctx.role).toBe("owner");
    expect(await service.listMembers(ctx)).toHaveLength(1);
  });

  it("accepte le fuseau envoyé par le navigateur, y compris UTC", async () => {
    const alice = await createUser("Alice");
    const { household } = await service.createHousehold(alice, { name: "X", timezone: "UTC" });
    expect(household.timezone).toBe("UTC");
  });

  it("refuse un nom vide ou un fuseau inconnu", async () => {
    const alice = await createUser("Alice");
    await expect(service.createHousehold(alice, { name: "  " })).rejects.toThrow();
    await expect(service.createHousehold(alice, { name: "X", timezone: "Mars/Olympus" })).rejects.toThrow();
  });
});

describe("couleur de l'accueil", () => {
  it("prune par défaut, changée par le propriétaire pour tout le foyer, valeur inconnue refusée", async () => {
    const alice = await createUser("Alice");
    await service.createHousehold(alice, { name: "Famille Martin" });
    const ctx = await contextFor(alice);
    expect(ctx.homeColor).toBe("prune");
    await service.setHomeColor(ctx, { color: "bleu-roi" });
    expect((await contextFor(alice)).homeColor).toBe("bleu-roi");
    await expect(service.setHomeColor(ctx, { color: "rouge-pompier" })).rejects.toThrow();
    await expect(service.setHomeColor({ ...ctx, role: "parent" }, { color: "nuit" })).rejects.toThrow();
  });
});

describe("invitation du second parent", () => {
  it("parcours complet : inviter, prévisualiser, accepter", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob", "bob@exemple.fr");
    await service.createHousehold(alice, { name: "Famille Martin" });
    const ctx = await contextFor(alice);

    const { token, invitation } = await service.createInvitation(ctx, { email: " Bob@Exemple.fr " });
    expect(invitation.email).toBe("bob@exemple.fr");
    expect(invitation.tokenHash).not.toContain(token);

    expect(await service.previewInvitation(token)).toEqual({
      status: "valid",
      householdName: "Famille Martin",
      email: "bob@exemple.fr",
    });

    await service.acceptInvitation(bob, token);
    const bobCtx = await contextFor(bob);
    expect(bobCtx.householdId).toBe(ctx.householdId);
    expect(bobCtx.role).toBe("parent");
    expect(await service.listMembers(ctx)).toHaveLength(2);

    // Usage unique
    expect((await service.previewInvitation(token)).status).toBe("used");
    await expect(service.acceptInvitation(bob, token)).rejects.toMatchObject({ code: "INVITATION_INVALID" });
  });

  it("un compte qui avait déjà créé son foyer (vide) le quitte en rejoignant", async () => {
    const alice = await createUser("Alice");
    const marie = await createUser("Marie", "marie@exemple.fr");
    await service.createHousehold(marie, { name: "Foyer de Marie" });
    await service.createHousehold(alice, { name: "Famille Martin" });
    const ctx = await contextFor(alice);
    const { token } = await service.createInvitation(ctx, { email: "marie@exemple.fr" });

    await service.acceptInvitation(marie, token);
    const mine = await service.listMyHouseholds(marie.id);
    expect(mine.map((m) => m.householdName)).toEqual(["Famille Martin"]);
    expect((await contextFor(marie)).householdId).toBe(ctx.householdId);
  });

  it("ne supprime jamais un foyer partagé, ni le dernier foyer", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob", "bob@exemple.fr");
    const carla = await createUser("Carla", "carla@exemple.fr");
    await service.createHousehold(bob, { name: "Foyer de Bob" });
    const bobCtx = await contextFor(bob);
    const invite = await service.createInvitation(bobCtx, { email: "carla@exemple.fr" });
    await service.acceptInvitation(carla, invite.token);

    await service.createHousehold(alice, { name: "Famille Martin" });
    const ctx = await contextFor(alice);
    const { token } = await service.createInvitation(ctx, { email: "bob@exemple.fr" });
    await service.acceptInvitation(bob, token);
    // Le foyer de Bob est partagé avec Carla : il est conservé.
    expect((await service.listMyHouseholds(bob.id)).map((m) => m.householdName)).toEqual([
      "Foyer de Bob",
      "Famille Martin",
    ]);

    // Un seul foyer solo, sans autre foyer : rien n'est supprimé.
    expect(await service.removeSoloHouseholds(alice.id)).toEqual([]);
    expect(await service.listMyHouseholds(alice.id)).toHaveLength(1);
  });

  it("refuse une autre adresse que celle invitée", async () => {
    const alice = await createUser("Alice");
    const mallory = await createUser("Mallory", "mallory@exemple.fr");
    await service.createHousehold(alice, { name: "Famille Martin" });
    const { token } = await service.createInvitation(await contextFor(alice), { email: "bob@exemple.fr" });
    await expect(service.acceptInvitation(mallory, token)).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await service.listMyHouseholds(mallory.id)).toHaveLength(0);
  });

  it("refuse une invitation expirée ou annulée", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob", "bob@exemple.fr");
    await service.createHousehold(alice, { name: "Famille Martin" });
    const ctx = await contextFor(alice);

    const expired = await service.createInvitation(ctx, { email: "bob@exemple.fr" });
    await adminPool.query(`update household_invitation set expires_at = now() - interval '1 minute' where id = $1`, [
      expired.invitation.id,
    ]);
    expect((await service.previewInvitation(expired.token)).status).toBe("expired");
    await expect(service.acceptInvitation(bob, expired.token)).rejects.toMatchObject({
      code: "INVITATION_INVALID",
    });

    const revoked = await service.createInvitation(ctx, { email: "bob@exemple.fr" });
    await service.revokeInvitation(ctx, revoked.invitation.id);
    expect((await service.previewInvitation(revoked.token)).status).toBe("revoked");
  });

  it("une nouvelle invitation annule la précédente pour la même adresse", async () => {
    const alice = await createUser("Alice");
    await service.createHousehold(alice, { name: "Famille Martin" });
    const ctx = await contextFor(alice);
    const first = await service.createInvitation(ctx, { email: "bob@exemple.fr" });
    await service.createInvitation(ctx, { email: "bob@exemple.fr" });
    expect((await service.previewInvitation(first.token)).status).toBe("revoked");
    expect(await service.listOpenInvitations(ctx)).toHaveLength(1);
  });

  it("un jeton inconnu ou mal formé est simplement « introuvable »", async () => {
    expect((await service.previewInvitation("x".repeat(43))).status).toBe("not_found");
    expect((await service.previewInvitation("'; drop table household; --")).status).toBe("not_found");
  });
});

describe("droits par rôle", () => {
  it("un parent ne peut ni inviter, ni retirer, ni renommer ; le propriétaire ne peut pas être retiré", async () => {
    const alice = await createUser("Alice");
    const bob = await createUser("Bob", "bob@exemple.fr");
    await service.createHousehold(alice, { name: "Famille Martin" });
    const aliceCtx = await contextFor(alice);
    const { token } = await service.createInvitation(aliceCtx, { email: bob.email });
    await service.acceptInvitation(bob, token);
    const bobCtx = await contextFor(bob);

    await expect(service.createInvitation(bobCtx, { email: "x@exemple.fr" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(service.removeMember(bobCtx, aliceCtx.memberId)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(service.renameHousehold(bobCtx, { name: "Pirate" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(service.removeMember(aliceCtx, aliceCtx.memberId)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    await service.removeMember(aliceCtx, bobCtx.memberId);
    expect(await service.listMyHouseholds(bob.id)).toHaveLength(0);
  });
});
