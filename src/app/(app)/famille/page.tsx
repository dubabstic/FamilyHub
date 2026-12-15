import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/form";
import { formatDate } from "@/lib/dates";
import {
  removeMemberAction,
  revokeInvitationAction,
} from "@/modules/households/actions";
import { listMembers, listOpenInvitations } from "@/modules/households/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { InviteForm } from "./invite-form";
import { RenameHouseholdForm } from "./rename-form";

const ROLE_LABELS = { owner: "Propriétaire", parent: "Parent", caregiver: "Aidant" } as const;

export default async function FamilyPage() {
  const ctx = await getHouseholdContext();
  const canManage = can(ctx.role, "members.invite");
  const [members, invitations] = await Promise.all([
    listMembers(ctx),
    canManage ? listOpenInvitations(ctx) : Promise.resolve([]),
  ]);
  const now = new Date();

  return (
    <>
      <h1 className="text-2xl font-semibold">Famille</h1>

      <Card title="Membres du foyer">
        <ul className="flex flex-col divide-y divide-neutral-200">
          {members.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-3 py-2">
              <div className="flex flex-col">
                <span className="font-medium">
                  {member.displayName}
                  {member.id === ctx.memberId ? " (vous)" : ""}
                </span>
                <span className="text-sm text-neutral-600">
                  {ROLE_LABELS[member.role]} · {member.email}
                </span>
              </div>
              {can(ctx.role, "members.remove") && member.role !== "owner" ? (
                <ActionButton action={removeMemberAction} id={member.id} label="Retirer" />
              ) : null}
            </li>
          ))}
        </ul>
      </Card>

      {canManage ? (
        <Card title="Inviter l'autre parent">
          <InviteForm />
          {invitations.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Invitations en attente</h3>
              <ul className="flex flex-col divide-y divide-neutral-200 text-sm">
                {invitations.map((invitation) => (
                  <li key={invitation.id} className="flex items-center justify-between gap-3 py-2">
                    <span>
                      {invitation.email} ·{" "}
                      {invitation.expiresAt <= now
                        ? "expirée"
                        : `expire le ${formatDate(invitation.expiresAt, ctx.timezone)}`}
                    </span>
                    <ActionButton action={revokeInvitationAction} id={invitation.id} label="Annuler" />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      ) : null}

      {can(ctx.role, "household.update") ? (
        <Card title="Réglages du foyer">
          <RenameHouseholdForm name={ctx.householdName} />
        </Card>
      ) : null}
    </>
  );
}
