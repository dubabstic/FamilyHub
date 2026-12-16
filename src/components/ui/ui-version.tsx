"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_UI_VERSION,
  UI_VERSION_STORAGE_KEY,
  parseUiVersion,
  type UiVersion,
} from "@/lib/ui-version";
import { PillButton, PillGroup } from "./sliding-pill";

const listeners = new Set<() => void>();

function read(): UiVersion {
  return parseUiVersion(document.documentElement.dataset.uiVersion);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Un changement fait dans un autre onglet est repris ici aussi.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== UI_VERSION_STORAGE_KEY) return;
    document.documentElement.dataset.uiVersion = parseUiVersion(event.newValue);
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Version d'interface active (V1 côté serveur, la vraie valeur dès l'hydratation). */
export function useUiVersion(): UiVersion {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_UI_VERSION);
}

export function setUiVersion(version: UiVersion) {
  document.documentElement.dataset.uiVersion = version;
  try {
    localStorage.setItem(UI_VERSION_STORAGE_KEY, version);
  } catch {
    // Navigation privée stricte : le choix vaut pour cette visite seulement.
  }
  for (const listener of listeners) listener();
}

const OPTIONS: { value: UiVersion; label: string }[] = [
  { value: "v1", label: "Actuel (V1)" },
  { value: "v2", label: "Nouveau (V2)" },
];

/** Interrupteur V1 / V2, effet immédiat, mémorisé sur cet appareil. */
export function UiVersionSwitch() {
  const version = useUiVersion();
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Version de l'interface" className="flex rounded-full bg-muted p-1">
        <PillGroup id="version-interface" active={version}>
          {OPTIONS.map((option) => (
            <PillButton
              key={option.value}
              value={option.value}
              onClick={() => setUiVersion(option.value)}
              pillClassName="rounded-full bg-accent shadow-accent"
              className="flex min-h-9 flex-1 items-center justify-center rounded-full px-3 text-meta font-semibold text-ink-soft transition-colors not-data-active:hover:text-ink data-active:text-on-accent"
            >
              {option.label}
            </PillButton>
          ))}
        </PillGroup>
      </div>
      <p className="text-meta text-ink-soft">
        Change seulement l&apos;apparence, sur cet appareil. Vos données ne bougent pas.
      </p>
    </div>
  );
}
