import { redirect } from "next/navigation";
import { safeInternalPath } from "@/lib/safe-redirect";
import { getSessionUser } from "@/server/context";
import { AuthForm } from "../auth-form";

export default async function SignInPage({ searchParams }: PageProps<"/connexion">) {
  const next = safeInternalPath((await searchParams).next, "");
  if (await getSessionUser()) redirect(next || "/");
  return (
    <>
      <h1 className="text-2xl font-semibold">Connexion</h1>
      <AuthForm mode="signin" next={next || undefined} />
    </>
  );
}
