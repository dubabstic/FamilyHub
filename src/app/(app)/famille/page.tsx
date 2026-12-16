import { Users } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/avatar";
import { Card, PageTitle, RowList } from "@/components/ui/form";
import { HomeColorPicker } from "@/components/ui-v2/home-color-picker";
import { formatDate } from "@/lib/dates";
import {
  removeMemberAction,
  revokeInvitationAction,
} from "@/modules/households/actions";
import { listMembers, listOpenInvitations } from "@/modules/households/service";
import Link from "next/link";
import { isAdminEmail } from "@/modules/admin/service";
import { getHouseholdContext, getSessionUser } from "@/server/context";
import { can } from "@/server/permissions";
import { InviteForm } from "./invite-form";
import { RenameHouseholdForm } from "./rename-form";

const ROLE_LABELS = { owner: "Propriétaire", parent: "Parent", caregiver: "Aidant" } as const;
// V2 : badge de rôle coloré.
const ROLE_BADGES = {
  owner: "bg-family-soft text-family",
  parent: "bg-kids-soft text-kids",
  caregiver: "bg-health-soft text-health",
} as const;

export default async function FamilyPage() {
  const ctx = await getHouseholdContext();
  const canManage = can(ctx.role, "members.invite");
  const [members, invitations] = await Promise.all([
    listMembers(ctx),
    canManage ? listOpenInvitations(ctx) : Promise.resolve([]),
  ]);
  const now = new Date();
  const isAdmin = isAdminEmail((await getSessionUser())?.email);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle eyebrow="Votre foyer" icon={<Users size={24} aria-hidden />}>
        {ctx.householdName}
      </PageTitle>

      <Card title="Membres du foyer">
        <RowList>
          {members.map((member) => (
            <li key={member.id} className="flex items-center gap-3 py-3">
              <Avatar id={member.id} name={member.displayName} decorative className="v2:h-13 v2:w-13 v2:text-sm" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-h3 font-semibold text-ink">
                  {member.displayName}
                  {member.id === ctx.memberId ? <span className="font-normal text-ink-soft"> (vous)</span> : null}
                </span>
                <span className="truncate text-meta text-ink-soft">
                  <span className="v2:hidden">{ROLE_LABELS[member.role]} · </span>
                  {member.email}
                </span>
                <span
                  className={`mt-1 hidden self-start rounded-full px-2 py-0.5 text-badge font-bold tracking-[0.06em] uppercase v2:inline ${ROLE_BADGES[member.role]}`}
                >
                  {ROLE_LABELS[member.role]}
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
        <Card title="Inviter l'autre parent" className="v2:border-transparent v2:bg-muted">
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

      <Card title="Couleur de l'accueil">
        <HomeColorPicker current={ctx.homeColor} canEdit={can(ctx.role, "household.update")} />
      </Card>
      {isAdmin ? (
        <Link href="/admin" className="self-start text-meta font-medium text-ink-soft underline hover:text-ink">
          Page Admin (visible par toi seul)
        </Link>
      ) : null}
    </div>
  );
}
