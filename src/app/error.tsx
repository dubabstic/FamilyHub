"use client";

import { Button } from "@/components/ui/form";
import { PublicShell } from "@/components/ui/public-shell";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PublicShell title="Une erreur est survenue" subtitle="Réessayez dans un instant. Si le problème continue, rechargez la page.">
      <Button type="button" onClick={reset}>
        Réessayer
      </Button>
    </PublicShell>
  );
}
