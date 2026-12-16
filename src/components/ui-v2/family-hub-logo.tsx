import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Logo V2 « Galets » : un toit doux au-dessus de trois galets (parent, enfant, bébé).
 * Fichiers dans public/logo/ (texte vectorisé : identique sur tous les appareils).
 * - "vertical" : nom sous le symbole, avec la phrase d'accroche (connexion, bienvenue…)
 * - "horizontal" : symbole + nom côte à côte (menu latéral)
 * - "symbole" : symbole seul, 32 px (navigation compacte)
 */
export function FamilyHubLogo({
  variant = "horizontal",
  tagline = false,
  className,
}: {
  variant?: "vertical" | "horizontal" | "symbole";
  tagline?: boolean;
  className?: string;
}) {
  if (variant === "symbole") {
    return (
      <Image src="/logo/familyhub-symbole.svg" alt="FamilyHub" width={92} height={80} className={cn("h-8 w-auto", className)} />
    );
  }
  if (variant === "vertical") {
    return (
      <span className={cn("inline-flex flex-col items-center gap-2", className)}>
        <Image src="/logo/familyhub-vertical.svg" alt="FamilyHub" width={336} height={226} className="h-28 w-auto" priority />
        {tagline ? <span className="text-eyebrow font-bold tracking-[0.08em] text-ink-faint uppercase">La maison en harmonie</span> : null}
      </span>
    );
  }
  return (
    <Image src="/logo/familyhub-horizontal.svg" alt="FamilyHub" width={560} height={94} className={cn("h-9 w-auto", className)} />
  );
}
