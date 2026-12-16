import type { HouseholdRole } from "@/modules/households/schema";
import { forbidden } from "./errors";

/**
 * Qui peut faire quoi dans un foyer. Les rôles sont fixes et définis ici, pas en base :
 * ajouter un rôle ou un droit = modifier ce tableau (et ses tests).
 */
const PERMISSIONS = {
  "household.update": ["owner"],
  "members.invite": ["owner"],
  "members.remove": ["owner"],
  "content.read": ["owner", "parent", "caregiver"],
  "content.write": ["owner", "parent"],
  // Documents privés des enfants (carte ISI+, mutuelle…) : parents uniquement, jamais les accompagnants.
  "documents.read": ["owner", "parent"],
  "documents.write": ["owner", "parent"],
} as const satisfies Record<string, readonly HouseholdRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: HouseholdRole, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly HouseholdRole[]).includes(role);
}

export function assertCan(role: HouseholdRole, permission: Permission): void {
  if (!can(role, permission)) throw forbidden();
}
