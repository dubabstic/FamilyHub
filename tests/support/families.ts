import * as households from "@/modules/households/service";
import type { HouseholdContext, SessionUser } from "@/server/context-types";
import { createUser } from "./db";

export type Family = { user: SessionUser; ctx: HouseholdContext };

/** Crée un utilisateur et son foyer ; renvoie le contexte du propriétaire. */
export async function createFamily(name: string): Promise<Family> {
  const user = await createUser(name);
  const { household, member } = await households.createHousehold(user, { name: `Famille ${name}` });
  return {
    user,
    ctx: {
      userId: user.id,
      householdId: household.id,
      householdName: household.name,
      timezone: household.timezone,
      homeColor: "prune",
      memberId: member.id,
      role: "owner",
      user,
    },
  };
}

/** Ajoute un second parent (rôle parent) au foyer, via une vraie invitation. */
export async function addParent(family: Family, name: string): Promise<Family> {
  const user = await createUser(name);
  const { token } = await households.createInvitation(family.ctx, { email: user.email });
  const { member } = await households.acceptInvitation(user, token);
  return { user, ctx: { ...family.ctx, userId: user.id, memberId: member.id, role: "parent", user } };
}
