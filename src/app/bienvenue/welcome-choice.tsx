"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button, Field, SecondaryButton } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { extractInvitationToken } from "@/modules/households/invitation-link";
import { CreateHouseholdForm } from "./create-household-form";

type Choice = "join" | "create";

/**
 * Premier écran après l'inscription : rejoindre un foyer existant grâce au lien
 * d'invitation reçu (par e-mail, SMS…), ou créer son propre foyer.
 */
export function WelcomeChoice() {
  const [choice, setChoice] = useState<Choice>("join");
  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Que voulez-vous faire ?" className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1">
        <ChoiceTab selected={choice === "join"} onClick={() => setChoice("join")}>
          Rejoindre
        </ChoiceTab>
        <ChoiceTab selected={choice === "create"} onClick={() => setChoice("create")}>
          Créer
        </ChoiceTab>
      </div>
      {choice === "join" ? <JoinByLinkForm onCreateInstead={() => setChoice("create")} /> : <CreateHouseholdForm />}
    </div>
  );
}

function ChoiceTab({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-xl px-3 text-sm font-semibold transition-colors",
        selected ? "bg-surface text-ink shadow-card" : "text-ink-soft hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

function JoinByLinkForm({ onCreateInstead }: { onCreateInstead: () => void }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get("link") ?? "");
        const token = extractInvitationToken(value);
        if (!token) {
          setError("Ce lien ne ressemble pas à une invitation FamilyHub. Copiez le lien complet reçu.");
          return;
        }
        router.push(`/invitation/${token}`);
      }}
    >
      <p className="text-sm text-ink-soft">
        Un membre de la famille vous a envoyé un lien d&apos;invitation (par e-mail, SMS ou message) ? Ouvrez-le
        directement, ou collez-le ici.
      </p>
      <Field
        label="Lien d'invitation"
        name="link"
        placeholder="https://…/invitation/…"
        autoComplete="off"
        required
        errors={error ? [error] : undefined}
        onChange={() => setError(null)}
      />
      <Button type="submit" className="w-full">
        Rejoindre le foyer
      </Button>
      <SecondaryButton type="button" onClick={onCreateInstead} className="w-full">
        Je n&apos;ai pas de lien : créer mon foyer
      </SecondaryButton>
    </form>
  );
}
