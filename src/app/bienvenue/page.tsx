import { redirect } from "next/navigation";
import { listMyHouseholds } from "@/modules/households/service";
import { requireUser } from "@/server/context";
import { PublicShell } from "@/components/ui/public-shell";
import { WelcomeChoice } from "./welcome-choice";

export default async function WelcomePage() {
  const user = await requireUser();
  if ((await listMyHouseholds(user.id)).length > 0) redirect("/accueil");
  return (
    <PublicShell
      title={`Bienvenue, ${user.name}`}
      subtitle="Rejoignez la famille qui vous a invité·e, ou créez votre propre foyer."
    >
      <WelcomeChoice />
    </PublicShell>
  );
}
