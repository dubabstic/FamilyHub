"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { type ComponentProps, createContext, type ReactNode, useContext, useState } from "react";
import { cn } from "@/lib/cn";
import { SPRING } from "./motion-tokens";

const PillContext = createContext<{ id: string; shown: string; choose: (value: string) => void } | null>(null);

/**
 * Groupe de choix avec une pastille qui glisse vers le choix actif.
 * La pastille part dès l'appui, sans attendre que la nouvelle page soit chargée.
 */
export function PillGroup({ id, active, children }: { id: string; active: string; children: ReactNode }) {
  const [choice, setChoice] = useState({ value: active, from: active });
  // Dès que la page affiche un autre choix, c'est elle qui a raison.
  const shown = choice.from === active ? choice.value : active;
  return (
    <PillContext value={{ id, shown, choose: (value) => setChoice({ value, from: active }) }}>{children}</PillContext>
  );
}

function usePill(value: string) {
  const group = useContext(PillContext);
  if (!group) throw new Error("À utiliser dans un <PillGroup>.");
  return { ...group, isShown: group.shown === value };
}

/** Pastille seule (à placer dans un élément « relative isolate »). */
export function Pill({ value, className }: { value: string; className: string }) {
  const { id, shown, isShown } = usePill(value);
  if (!isShown) return null;
  return (
    <motion.span
      aria-hidden
      layoutId={id}
      layoutDependency={shown}
      transition={SPRING}
      className={cn("absolute -z-10", className)}
    />
  );
}

/** Bouton du groupe, quand le choix ne change pas d'adresse. */
export function PillButton({
  value,
  pillClassName,
  className,
  children,
  ...props
}: { value: string; pillClassName: string } & ComponentProps<"button">) {
  const { isShown } = usePill(value);
  return (
    <button
      type="button"
      data-active={isShown || undefined}
      aria-pressed={isShown}
      className={cn("group relative isolate", className)}
      {...props}
    >
      <Pill value={value} className={cn("inset-0", pillClassName)} />
      {children}
    </button>
  );
}

/** Lien du groupe ; `data-active` permet de colorer son contenu quand il est choisi. */
export function PillLink({
  value,
  pillClassName,
  current = "page",
  className,
  children,
  ...props
}: {
  value: string;
  /** Pastille derrière tout le lien ; à omettre si elle est placée à la main avec <Pill>. */
  pillClassName?: string;
  current?: "page" | "date";
} & ComponentProps<typeof Link>) {
  const { isShown, choose } = usePill(value);
  return (
    <Link
      data-active={isShown || undefined}
      aria-current={isShown ? current : undefined}
      onNavigate={() => choose(value)}
      className={cn("group relative isolate", className)}
      {...props}
    >
      {pillClassName ? <Pill value={value} className={cn("inset-0", pillClassName)} /> : null}
      {children}
    </Link>
  );
}
