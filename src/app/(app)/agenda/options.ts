import "server-only";
import { listChildren } from "@/modules/children/service";
import { listMembers } from "@/modules/households/service";
import type { HouseholdContext } from "@/server/context-types";

/** Membres et enfants du foyer, sous forme d'options de formulaire. */
export async function memberAndChildOptions(ctx: HouseholdContext) {
  const [members, kids] = await Promise.all([listMembers(ctx), listChildren(ctx)]);
  return {
    members: members.map((m) => ({ value: m.id, label: m.displayName })),
    kids: kids.map((k) => ({ value: k.id, label: k.firstName })),
  };
}
