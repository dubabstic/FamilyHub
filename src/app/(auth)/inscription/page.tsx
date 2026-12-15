import { redirect } from "next/navigation";
import { safeInternalPath } from "@/lib/safe-redirect";
import { getSessionUser } from "@/server/context";
import { PublicShell } from "@/components/ui/public-shell";
import { AuthForm } from "../auth-form";

export default async function SignUpPage({ searchParams }: PageProps<"/inscription">) {
  const next = safeInternalPath((await searchParams).next, "");
  if (await getSessionUser()) redirect(next || "/");
  return (
    <PublicShell title="Créer un compte" subtitle="Agenda, repas, courses et tâches, partagés entre parents.">
      <AuthForm mode="signup" next={next || undefined} />
    </PublicShell>
  );
}
