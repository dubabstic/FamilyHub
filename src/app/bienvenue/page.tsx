import { redirect } from "next/navigation";
import { listMyHouseholds } from "@/modules/households/service";
import { requireUser } from "@/server/context";
import { CreateHouseholdForm } from "./create-household-form";

export default async function WelcomePage() {
  const user = await requireUser();
  if ((await listMyHouseholds(user.id)).length > 0) redirect("/famille");
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6 pt-16">
      <h1 className="text-2xl font-semibold">Bienvenue, {user.name}</h1>
      <p className="text-sm">
        Créez votre foyer. Vous pourrez ensuite inviter l&apos;autre parent. Si vous avez reçu une
        invitation, ouvrez simplement le lien reçu.
      </p>
      <CreateHouseholdForm />
    </main>
  );
}
