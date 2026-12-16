import { ChevronRight, LogOut, Settings, ShieldCheck, User, Users } from "@/components/icons";
import { Card, PageTitle } from "@/components/ui/form";
import { HomeColorPicker } from "@/components/ui-v2/home-color-picker";
import { isAdminEmail } from "@/modules/admin/service";
import { listMembers, listOpenInvitations } from "@/modules/households/service";
import { signOutAction } from "@/server/auth/actions";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import Link from "next/link";
import type { ReactNode } from "react";
import { RenameHouseholdForm } from "./rename-form";

export const metadata = { title: "Paramètres" };

/** Ligne cliquable « titre / détail / › » qui mène à une autre page. */
function LinkRow({ href, title, detail, icon }: { href: string; title: string; detail: string; icon: ReactNode }) {
  return (
    <Link
      href={href}
      className="-mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-ink-soft">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-h3 font-semibold text-ink">{title}</span>
        <span className="truncate text-meta text-ink-soft">{detail}</span>
      </span>
      <ChevronRight size={18} className="text-ink-faint" aria-hidden />
    </Link>
  );
}

function plural(count: number, word: string) {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
}

export default async function SettingsPage() {
  const ctx = await getHouseholdContext();
  const isOwner = can(ctx.role, "household.update");
  const [members, invitations] = await Promise.all([
    listMembers(ctx),
    can(ctx.role, "members.invite") ? listOpenInvitations(ctx) : Promise.resolve([]),
  ]);
  const now = new Date();
  const pending = invitations.filter((invitation) => invitation.expiresAt > now).length;
  const isAdmin = isAdminEmail(ctx.user.email);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle eyebrow="Mon compte" icon={<Settings size={24} aria-hidden />}>
        Paramètres
      </PageTitle>

      <Card title="Mon foyer">
        {isOwner ? (
          <RenameHouseholdForm name={ctx.householdName} />
        ) : (
          <p className="text-sm text-ink">
            <span className="text-ink-soft">Nom du foyer : </span>
            {ctx.householdName}
          </p>
        )}
        <LinkRow
          href="/famille"
          title="Membres et invitations"
          detail={
            pending > 0
              ? `${plural(members.length, "membre")} · ${plural(pending, "invitation")} en attente`
              : plural(members.length, "membre")
          }
          icon={<Users size={18} aria-hidden />}
        />
      </Card>

      <Card title="Couleur de l'app">
        <HomeColorPicker current={ctx.homeColor} canEdit={isOwner} />
      </Card>

      <Card title="Mon compte">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-ink-soft">
            <User size={18} aria-hidden />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-h3 font-semibold text-ink">{ctx.user.name}</span>
            <span className="truncate text-meta text-ink-soft">{ctx.user.email}</span>
          </span>
        </div>
        <form action={signOutAction}>
          <button
            type="submit"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-danger transition-colors hover:bg-muted"
          >
            <LogOut size={18} aria-hidden />
            Se déconnecter
          </button>
        </form>
      </Card>

      {isAdmin ? (
        <Card title="Administration" className="border-dashed v2:border-dashed v2:border-ink-faint">
          <LinkRow
            href="/admin"
            title="Page Admin"
            detail="Visible par toi seul : comptes, foyers, activité"
            icon={<ShieldCheck size={18} aria-hidden />}
          />
        </Card>
      ) : null}
    </div>
  );
}
