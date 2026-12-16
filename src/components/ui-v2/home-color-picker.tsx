"use client";

import { Check } from "@/components/icons";
import { useSyncExternalStore } from "react";
import {
  DEFAULT_HOME_COLOR,
  HOME_COLORS,
  HOME_COLOR_STORAGE_KEY,
  parseHomeColor,
  type HomeColor,
} from "@/lib/home-color";

const listeners = new Set<() => void>();

function read(): HomeColor {
  return parseHomeColor(document.documentElement.dataset.homeColor);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function choose(color: HomeColor) {
  document.documentElement.dataset.homeColor = color;
  try {
    localStorage.setItem(HOME_COLOR_STORAGE_KEY, color);
  } catch {
    // Navigation privée stricte : le choix vaut pour cette visite seulement.
  }
  for (const listener of listeners) listener();
}

/** Choix de la couleur du bandeau d'accueil (V2), effet immédiat, mémorisé sur cet appareil. */
export function HomeColorPicker() {
  const current = useSyncExternalStore(subscribe, read, () => DEFAULT_HOME_COLOR);
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Couleur de l'accueil" className="grid grid-cols-5 gap-x-2 gap-y-3">
        {HOME_COLORS.map((color) => {
          const active = color.id === current;
          return (
            <button
              key={color.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => choose(color.id)}
              className="flex flex-col items-center gap-1.5"
            >
              <span
                className="grid h-11 w-11 place-items-center rounded-full text-white transition-shadow"
                style={{
                  background: color.hex,
                  boxShadow: active ? `0 0 0 3px var(--color-canvas), 0 0 0 5px ${color.hex}` : undefined,
                }}
              >
                {active ? <Check size={20} strokeWidth={3} aria-hidden /> : null}
              </span>
              <span className={active ? "text-badge font-bold text-ink" : "text-badge text-ink-soft"}>{color.label}</span>
            </button>
          );
        })}
      </div>
      <p className="text-meta text-ink-soft">La couleur du grand bandeau de l&apos;accueil, sur cet appareil.</p>
    </div>
  );
}
