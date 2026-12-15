import { ButtonLink } from "@/components/ui/form";
import { PublicShell } from "@/components/ui/public-shell";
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
    <PublicShell
      title="Invitation"
      subtitle={
        preview.status === "valid" ? (
          <>
            Vous êtes invité·e à rejoindre le foyer <strong className="text-ink">{preview.householdName}</strong>.
          </>
        ) : undefined
      }
    >
      {preview.status !== "valid" ? (
        <p className="text-center text-sm text-ink">{UNAVAILABLE[preview.status]}</p>
      ) : (
        <>
          {user ? (
            user.email.toLowerCase() === preview.email.toLowerCase() ? (
              <AcceptInvitationForm token={token} />
            ) : (
              <p className="text-sm text-ink">
                Cette invitation a été envoyée à <strong>{preview.email}</strong>, mais vous êtes connecté·e
                avec {user.email}. Déconnectez-vous puis reconnectez-vous avec la bonne adresse.
              </p>
            )
          ) : (
            <div className="flex flex-col gap-3 text-sm text-ink">
              <p className="text-center">
                Créez un compte avec l&apos;adresse <strong>{preview.email}</strong>, ou connectez-vous si vous
                en avez déjà un.
              </p>
              <ButtonLink href={`/inscription?next=${encodeURIComponent(here)}`}>Créer un compte</ButtonLink>
              <ButtonLink variant="outline" href={`/connexion?next=${encodeURIComponent(here)}`}>
                Se connecter
              </ButtonLink>
            </div>
          )}
        </>
      )}
    </PublicShell>
  );
}
