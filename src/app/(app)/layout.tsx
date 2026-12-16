import { LogOut } from "@/components/icons";
import { BottomNav, SidebarNav } from "@/components/ui/app-nav";
import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/ui/illustrations";
import { FamilyHubLogo } from "@/components/ui-v2/family-hub-logo";
import { V1Only, V2Only } from "@/components/ui-v2/version-only";
import { signOutAction } from "@/server/auth/actions";
import { getHouseholdContext } from "@/server/context";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getHouseholdContext();

  const signOut = (
    <form action={signOutAction}>
      <button
        type="submit"
        className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-ink-soft hover:bg-muted hover:text-ink"
      >
        <LogOut size={20} aria-hidden />
        Se déconnecter
      </button>
    </form>
  );

  return (
    // Coque d'app : la page ne défile pas, seule la zone centrale défile et la barre du bas est
    // posée en bas, sans position fixed. Sur iPhone (iOS 26), après la fermeture du clavier, Safari
    // laisse les éléments « fixed » décalés vers le haut : la barre se retrouvait au milieu de l'écran.
    <div data-home-color={ctx.homeColor} data-app-shell className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <SidebarNav
        header={
          <>
            <V1Only>
              <Logo />
            </V1Only>
            <V2Only>
              <FamilyHubLogo variant="horizontal" />
            </V2Only>
            {/* Un seul foyer actif en V1 : on affiche son nom (le choix du foyer viendra plus tard). */}
            <div className="flex items-center gap-3 rounded-2xl bg-muted p-3">
              <Avatar id={ctx.householdId} name={ctx.householdName} size="sm" decorative />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold text-ink">{ctx.householdName}</span>
                <span className="truncate text-badge text-ink-soft">{ctx.user.name}</span>
              </div>
            </div>
          </>
        }
        footer={signOut}
      />
      <div id="app-scroll" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <div className="flex flex-1 flex-col pb-8 lg:pb-10 lg:pl-60">
          <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-5 pt-6 lg:px-10 lg:pt-10">
            {children}
          </main>
        </div>
      </div>
      <BottomNav footer={signOut} />
    </div>
  );
}
