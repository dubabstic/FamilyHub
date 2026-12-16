/**
 * Étanchéité entre foyers. Deux familles sont créées ; on vérifie que l'une ne peut
 * ni lire, ni modifier, ni référencer les données de l'autre, à trois niveaux :
 *   1. les services métier,
 *   2. la base elle-même (RLS), avec des requêtes SQL volontairement SANS filtre,
 *   3. les clés étrangères « même foyer ».
 */
import { sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { child, household, householdInvitation, householdMember } from "@/server/db/schema";
import * as service from "@/modules/households/service";
import type { HouseholdContext, SessionUser } from "@/server/context-types";
import { closeDb, db } from "@/server/db/client";
import { withHousehold, withUser } from "@/server/db/tenant";
import { adminPool, createUser, resetDatabase } from "../support/db";

type Family = { user: SessionUser; ctx: HouseholdContext; invitationId: string; childId: string };

async function createFamily(name: string): Promise<Family> {
  const user = await createUser(name);
  const { household: h, member } = await service.createHousehold(user, { name: `Famille ${name}` });
  const ctx: HouseholdContext = {
    userId: user.id,
    householdId: h.id,
    householdName: h.name,
    timezone: h.timezone,
    homeColor: "prune",
    memberId: member.id,
    role: "owner",
    user,
  };
  const { invitation } = await service.createInvitation(ctx, { email: `invite-${name}@exemple.fr` });
  const [kid] = await withHousehold(ctx, (tx) =>
    tx.insert(child).values({ householdId: h.id, firstName: `Enfant ${name}`, birthDate: "2024-03-01" }).returning(),
  );
  return { user, ctx, invitationId: invitation.id, childId: kid!.id };
}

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

describe("niveau 1 : services métier", () => {
  it("chaque foyer ne voit que ses membres et ses invitations", async () => {
    const membersA = await service.listMembers(a.ctx);
    expect(membersA.map((m) => m.userId)).toEqual([a.user.id]);
    const invitesA = await service.listOpenInvitations(a.ctx);
    expect(invitesA.map((i) => i.id)).toEqual([a.invitationId]);
  });

  it("A ne peut ni annuler une invitation de B, ni retirer un membre de B", async () => {
    await expect(service.revokeInvitation(a.ctx, b.invitationId)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(service.removeMember(a.ctx, b.ctx.memberId)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await service.listOpenInvitations(b.ctx)).toHaveLength(1);
    expect(await service.listMembers(b.ctx)).toHaveLength(1);
  });

  it("un contexte falsifié (foyer de B, utilisateur de A) ne donne rien de plus", async () => {
    // Même si le code se trompait de foyer, la liste « mes foyers » de A ne contient pas B.
    const mine = await service.listMyHouseholds(a.user.id);
    expect(mine.map((m) => m.householdId)).toEqual([a.ctx.householdId]);
  });
});

describe("niveau 2 : la base refuse elle-même (RLS)", () => {
  it("des SELECT sans aucun filtre ne renvoient que les lignes du foyer actif", async () => {
    await withHousehold(a.ctx, async (tx) => {
      expect((await tx.select().from(household)).map((h) => h.id)).toEqual([a.ctx.householdId]);
      expect((await tx.select().from(householdMember)).map((m) => m.householdId)).toEqual([a.ctx.householdId]);
      expect((await tx.select().from(householdInvitation)).map((i) => i.id)).toEqual([a.invitationId]);
      expect((await tx.select().from(child)).map((c) => c.id)).toEqual([a.childId]);
    });
  });

  it("UPDATE et DELETE sans filtre n'atteignent jamais l'autre foyer", async () => {
    await withHousehold(a.ctx, async (tx) => {
      await tx.update(child).set({ firstName: "modifié" });
      await tx.delete(householdInvitation);
    });
    const kids = await adminPool.query(`select household_id, first_name from child order by first_name`);
    expect(kids.rows).toContainEqual({ household_id: b.ctx.householdId, first_name: "Enfant B" });
    const invites = await adminPool.query(`select id from household_invitation`);
    expect(invites.rows.map((r) => r.id)).toEqual([b.invitationId]);
  });

  it("INSERT dans un autre foyer est refusé", async () => {
    await expect(
      withHousehold(a.ctx, (tx) =>
        tx.insert(child).values({ householdId: b.ctx.householdId, firstName: "Intrus", birthDate: "2024-01-01" }),
      ),
    ).rejects.toThrow();
    await expect(
      withHousehold(a.ctx, (tx) =>
        tx.insert(householdMember).values({
          householdId: b.ctx.householdId,
          userId: a.user.id,
          role: "owner",
          displayName: "Intrus",
        }),
      ),
    ).rejects.toThrow();
    expect(await service.listMembers(b.ctx)).toHaveLength(1);
  });

  it("déplacer une ligne vers un autre foyer est refusé", async () => {
    await expect(
      withHousehold(a.ctx, (tx) =>
        tx.update(child).set({ householdId: b.ctx.householdId }).where(sql`${child.id} = ${a.childId}`),
      ),
    ).rejects.toThrow();
  });

  it("sans foyer actif, aucune donnée métier n'est visible", async () => {
    await withUser(a.user.id, async (tx) => {
      expect(await tx.select().from(child)).toHaveLength(0);
      expect(await tx.select().from(householdInvitation)).toHaveLength(0);
      // Seuls ses propres foyers et adhésions sont lisibles.
      expect((await tx.select().from(household)).map((h) => h.id)).toEqual([a.ctx.householdId]);
    });
    const bare = await db().transaction((tx) => tx.select().from(child));
    expect(bare).toHaveLength(0);
  });

  it("le rôle applicatif ne contourne pas RLS", async () => {
    const result = await db().execute(
      sql`select rolbypassrls, rolsuper from pg_roles where rolname = current_user`,
    );
    expect(result.rows[0]).toEqual({ rolbypassrls: false, rolsuper: false });
  });
});

describe("niveau 3 : clés étrangères « même foyer »", () => {
  it("une invitation ne peut pas désigner comme auteur un membre d'un autre foyer", async () => {
    // Exécuté avec le rôle propriétaire (sans RLS) : seule la contrainte peut bloquer.
    await expect(
      adminPool.query(
        `insert into household_invitation (household_id, email, role, token_hash, invited_by_member_id, expires_at)
         values ($1, 'x@exemple.fr', 'parent', 'hash-test', $2, now() + interval '1 day')`,
        [a.ctx.householdId, b.ctx.memberId],
      ),
    ).rejects.toThrow(/household_invitation_invited_by_fk/);
  });
});

describe("filet de sécurité pour les futurs modules", () => {
  it("toute table qui a une colonne household_id a RLS activée et une règle pour le rôle applicatif", async () => {
    const { rows } = await adminPool.query<{ table: string; rls: boolean; policies: number }>(`
      select c.relname as table, c.relrowsecurity as rls,
             (select count(*)::int from pg_policies p
               where p.tablename = c.relname and 'familyhub_app' = any(p.roles)) as policies
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
      join pg_attribute a on a.attrelid = c.oid and a.attname = 'household_id' and not a.attisdropped
      where c.relkind = 'r'
      order by 1`);
    expect(rows.length).toBeGreaterThanOrEqual(15);
    for (const row of rows) {
      expect({ table: row.table, rls: row.rls, hasPolicy: row.policies > 0 }).toEqual({
        table: row.table,
        rls: true,
        hasPolicy: true,
      });
    }
  });
});
