import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { parseHomeColor } from "@/lib/home-color";
import { listMyHouseholds, removeSoloHouseholds } from "@/modules/households/service";
import { auth } from "@/server/auth/auth";
import type { HouseholdContext, SessionUser } from "./context-types";

export type { HouseholdContext, SessionUser } from "./context-types";

/** Utilisateur connecté, ou null. Lu une seule fois par requête. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) return null;
  return { id: session.user.id, name: session.user.name, email: session.user.email };
});

/** Utilisateur connecté ; sinon redirection vers la page de connexion. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  return user;
}

/**
 * Contexte foyer de la requête. Sans foyer, redirection vers la création d'un foyer.
 * Si l'utilisateur appartient encore à plusieurs foyers partagés, le plus ancien est utilisé.
 */
export const getHouseholdContext = cache(async (): Promise<HouseholdContext> => {
  const user = await requireUser();
  let memberships = await listMyHouseholds(user.id);
  // Personne inscrite dans plusieurs foyers (ex. elle avait créé le sien avant d'accepter une invitation) :
  // on retire ses foyers « solo » pour qu'elle arrive dans le foyer partagé.
  if (memberships.length > 1 && (await removeSoloHouseholds(user.id)).length > 0) {
    memberships = await listMyHouseholds(user.id);
  }
  const [membership] = memberships;
  if (!membership) redirect("/bienvenue");
  return {
    userId: user.id,
    householdId: membership.householdId,
    householdName: membership.householdName,
    timezone: membership.timezone,
    homeColor: parseHomeColor(membership.homeColor),
    memberId: membership.memberId,
    role: membership.role,
    user,
  };
});
