import { Users } from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/avatar";
import { Card, PageTitle, RowList } from "@/components/ui/form";
import { UiVersionSwitch } from "@/components/ui/ui-version";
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
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle icon={<Users size={24} aria-hidden />}>{ctx.householdName}</PageTitle>

      <Card title="Membres du foyer">
        <RowList>
          {members.map((member) => (
            <li key={member.id} className="flex items-center gap-3 py-3">
              <Avatar id={member.id} name={member.displayName} decorative />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-h3 font-semibold text-ink">
                  {member.displayName}
                  {member.id === ctx.memberId ? <span className="font-normal text-ink-soft"> (vous)</span> : null}
                </span>
                <span className="truncate text-meta text-ink-soft">
                  {ROLE_LABELS[member.role]} · {member.email}
                </span>
              </div>
              {can(ctx.role, "members.remove") && member.role !== "owner" ? (
                <ActionButton action={removeMemberAction} id={member.id} label="Retirer" variant="danger" />
              ) : null}
            </li>
          ))}
        </RowList>
      </Card>

      {canManage ? (
        <Card title="Inviter l'autre parent">
          <InviteForm />
          {invitations.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="text-meta font-semibold text-ink-soft">Invitations en attente</h3>
              <ul className="flex flex-col divide-y divide-line text-sm text-ink">
                {invitations.map((invitation) => (
                  <li key={invitation.id} className="flex items-center justify-between gap-3 py-2">
                    <span>
                      {invitation.email} ·{" "}
                      {invitation.expiresAt <= now
                        ? "expirée"
                        : `expire le ${formatDate(invitation.expiresAt, ctx.timezone)}`}
                    </span>
                    <ActionButton action={revokeInvitationAction} id={invitation.id} label="Annuler" variant="danger" />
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

      <Card title="Apparence">
        <UiVersionSwitch />
      </Card>
    </div>
  );
}
