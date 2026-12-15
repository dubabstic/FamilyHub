import { redirect } from "next/navigation";
import { listMyHouseholds } from "@/modules/households/service";
import { requireUser } from "@/server/context";
import { PublicShell } from "@/components/ui/public-shell";
import { CreateHouseholdForm } from "./create-household-form";

export default async function WelcomePage() {
  const user = await requireUser();
  if ((await listMyHouseholds(user.id)).length > 0) redirect("/accueil");
  return (
    <PublicShell
      title={`Bienvenue, ${user.name}`}
      subtitle="Créez votre foyer, puis invitez l'autre parent. Si vous avez reçu une invitation, ouvrez simplement le lien reçu."
    >
      <CreateHouseholdForm />
    </PublicShell>
  );
}
