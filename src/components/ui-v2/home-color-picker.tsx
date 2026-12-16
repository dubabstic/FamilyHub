"use client";

import { Check } from "@/components/icons";
import { useOptimistic, useState, useTransition } from "react";
import { HOME_COLORS, type HomeColor } from "@/lib/home-color";
import { setHomeColorAction } from "@/modules/households/actions";

/** Choix de la couleur du bandeau de l'accueil (V2), enregistrée pour tout le foyer. */
export function HomeColorPicker({ current, canEdit }: { current: HomeColor; canEdit: boolean }) {
  const [shown, setShown] = useOptimistic(current);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function choose(color: HomeColor) {
    if (!canEdit || color === shown) return;
    setError(null);
    startTransition(async () => {
      setShown(color);
      const result = await setHomeColorAction(color);
      if (result && !result.ok) setError(result.message ?? "La couleur n'a pas pu être enregistrée.");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Couleur de l'accueil" aria-busy={pending} className="grid grid-cols-5 gap-x-2 gap-y-3">
        {HOME_COLORS.map((color) => {
          const active = color.id === shown;
          return (
            <button
              key={color.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={!canEdit}
              onClick={() => choose(color.id)}
              className="flex flex-col items-center gap-1.5 disabled:cursor-default"
            >
              <span
                className="grid h-11 w-11 place-items-center rounded-full text-white transition-shadow"
                style={{
                  background: color.hex,
                  boxShadow: active ? `0 0 0 3px var(--color-card-tint), 0 0 0 5px ${color.hex}` : undefined,
                }}
              >
                {active ? <Check size={20} strokeWidth={3} aria-hidden /> : null}
              </span>
              <span className={active ? "text-badge font-bold text-ink" : "text-badge text-ink-soft"}>{color.label}</span>
            </button>
          );
        })}
      </div>
      {error ? <p role="alert" className="text-meta text-danger">{error}</p> : null}
      <p className="text-meta text-ink-soft">
        {canEdit
          ? "La couleur du grand bandeau de l'accueil, pour toute la famille."
          : "La couleur du grand bandeau de l'accueil. Seul le propriétaire du foyer peut la changer."}
      </p>
    </div>
  );
}
