import { redirect } from "next/navigation";
import { safeInternalPath } from "@/lib/safe-redirect";
import { getSessionUser } from "@/server/context";
import { PublicShell } from "@/components/ui/public-shell";
import { AuthForm } from "../auth-form";

export default async function SignInPage({ searchParams }: PageProps<"/connexion">) {
  const next = safeInternalPath((await searchParams).next, "");
  if (await getSessionUser()) redirect(next || "/");
  return (
    <PublicShell title="Bon retour parmi nous" subtitle="Une famille bien organisée, une vie plus sereine.">
      <AuthForm mode="signin" next={next || undefined} />
    </PublicShell>
  );
}
