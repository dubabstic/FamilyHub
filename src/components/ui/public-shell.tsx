import type { ReactNode } from "react";
import { FamilyHubLogo } from "@/components/ui-v2/family-hub-logo";
import { V1Only, V2Only } from "@/components/ui-v2/version-only";
import { HomeIllustration, Logo } from "./illustrations";

/**
 * Mise en page des écrans hors application (connexion, inscription, bienvenue, invitation, erreurs) :
 * logo, illustration douce, puis une carte centrée.
 */
export function PublicShell({
  title,
  subtitle,
  children,
  illustration = true,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  illustration?: boolean;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-10 pb-12">
      <div className="flex justify-center">
        <V1Only>
          <Logo />
        </V1Only>
        <V2Only>
          <FamilyHubLogo variant="vertical" tagline />
        </V2Only>
      </div>
      {/* V2 : le logo remplace l'illustration de la maison. */}
      {illustration ? (
        <div className="flex justify-center v2:hidden">
          <HomeIllustration className="h-32 w-48" />
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5 text-center">
        <h1 className="text-h1 font-bold text-ink">{title}</h1>
        {subtitle ? <p className="text-sm text-ink-soft">{subtitle}</p> : null}
      </div>
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 shadow-card v2:rounded-3xl v2:p-6 v2:shadow-[0_24px_48px_-16px_rgb(45_30_62/0.16)]">{children}</div>
    </main>
  );
}
