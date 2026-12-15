import Link from "next/link";
import { previewInvitation } from "@/modules/households/service";
import { getSessionUser } from "@/server/context";
import { AcceptInvitationForm } from "./accept-form";

const UNAVAILABLE: Record<string, string> = {
  expired: "Cette invitation a expiré. Demandez-en une nouvelle.",
  used: "Cette invitation a déjà été utilisée.",
  revoked: "Cette invitation a été annulée.",
  not_found: "Ce lien d'invitation n'est pas valable.",
};

export default async function InvitationPage({ params }: PageProps<"/invitation/[token]">) {
  const { token } = await params;
  const preview = await previewInvitation(token);
  const user = await getSessionUser();
  const here = `/invitation/${token}`;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6 pt-16">
      <h1 className="text-2xl font-semibold">Invitation</h1>
      {preview.status !== "valid" ? (
        <p>{UNAVAILABLE[preview.status]}</p>
      ) : (
        <>
          <p>
            Vous êtes invité·e à rejoindre le foyer <strong>{preview.householdName}</strong>.
          </p>
          {user ? (
            user.email.toLowerCase() === preview.email.toLowerCase() ? (
              <AcceptInvitationForm token={token} />
            ) : (
              <p className="text-sm">
                Cette invitation a été envoyée à <strong>{preview.email}</strong>, mais vous êtes connecté·e
                avec {user.email}. Déconnectez-vous puis reconnectez-vous avec la bonne adresse.
              </p>
            )
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              <p>
                Créez un compte avec l&apos;adresse <strong>{preview.email}</strong>, ou connectez-vous si vous
                en avez déjà un.
              </p>
              <Link className="underline" href={`/inscription?next=${encodeURIComponent(here)}`}>
                Créer un compte
              </Link>
              <Link className="underline" href={`/connexion?next=${encodeURIComponent(here)}`}>
                Se connecter
              </Link>
            </div>
          )}
        </>
      )}
    </main>
  );
}
