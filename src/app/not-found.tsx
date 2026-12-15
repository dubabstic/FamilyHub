import { ButtonLink } from "@/components/ui/form";
import { PublicShell } from "@/components/ui/public-shell";

export default function NotFound() {
  return (
    <PublicShell title="Page introuvable" subtitle="Cette page n'existe pas, ou elle n'est pas accessible avec votre compte.">
      <ButtonLink href="/">Retour à l&apos;accueil</ButtonLink>
    </PublicShell>
  );
}
