"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-3 p-6">
      <h1 className="text-xl font-semibold">Une erreur est survenue</h1>
      <p className="text-sm">Réessayez dans un instant. Si le problème continue, rechargez la page.</p>
      <button type="button" onClick={reset} className="self-start underline">
        Réessayer
      </button>
    </main>
  );
}
