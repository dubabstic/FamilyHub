import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { parseHomeColor } from "@/lib/home-color";
import { listMyHouseholds } from "@/modules/households/service";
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
 * V1 : si l'utilisateur appartient à plusieurs foyers, le plus ancien est utilisé.
 */
export const getHouseholdContext = cache(async (): Promise<HouseholdContext> => {
  const user = await requireUser();
  const [membership] = await listMyHouseholds(user.id);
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
