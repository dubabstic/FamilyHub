"use client";

import { type ReactNode, useActionState } from "react";
import { cn } from "@/lib/cn";
import type { ActionResult } from "@/server/action";
import { buttonStyles, FormMessage } from "./form";
import { PressButton } from "./press";

/** Petit bouton qui déclenche une Server Action sur un identifiant et affiche l'éventuelle erreur. */
export function ActionButton<T>({
  action,
  id,
  label,
  pendingLabel = "…",
  variant = "ghost",
  icon,
  iconOnly = false,
  className,
}: {
  action: (prev: ActionResult<T> | null, formData: FormData) => Promise<ActionResult<T> | null>;
  id: string;
  label: string;
  pendingLabel?: string;
  variant?: keyof typeof buttonStyles;
  icon?: ReactNode;
  /** N'affiche que l'icône ; le libellé reste lu par les lecteurs d'écran et en info-bulle. */
  iconOnly?: boolean;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<ActionResult<T> | null, FormData>(action, null);
  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <PressButton
        type="submit"
        disabled={pending}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
        className={cn(buttonStyles[variant], iconOnly && "h-9 w-9 justify-center px-0", className)}
      >
        {icon}
        {iconOnly ? null : pending ? pendingLabel : label}
      </PressButton>
      <FormMessage state={state} />
    </form>
  );
}
