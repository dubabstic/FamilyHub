"use client";

import { Check } from "@/components/icons";
import { motion, useIsPresent } from "motion/react";
import { useActionState, useOptimistic, useTransition } from "react";
import { cn } from "@/lib/cn";
import type { ActionResult } from "@/server/action";
import { FormMessage } from "./form";
import { TICK } from "./motion-tokens";

/**
 * Case à cocher ronde (22 px) branchée sur une Server Action.
 * Elle se coche tout de suite à l'écran, puis l'action confirme (ou affiche l'erreur).
 */
export function RoundCheck<T>({
  action,
  value,
  checked,
  label,
}: {
  action: (prev: ActionResult<T> | null, formData: FormData) => Promise<ActionResult<T> | null>;
  /** Valeur envoyée dans le champ « id » du formulaire. */
  value: string;
  checked: boolean;
  label: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [, startTransition] = useTransition();
  const [state, formAction] = useActionState<ActionResult<T> | null, FormData>(action, null);
  // Une tâche cochée quitte la liste en fondu : sa case reste verte jusqu'au bout.
  const isPresent = useIsPresent();
  const shown = !isPresent && state?.ok ? !checked : optimistic;
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => {
          setOptimistic(!checked);
          formAction(data);
        });
      }}
      className="flex shrink-0 flex-col"
    >
      <input type="hidden" name="id" value={value} />
      <button
        type="submit"
        role="checkbox"
        aria-checked={shown}
        aria-label={label}
        className="flex h-11 w-11 items-center justify-center rounded-full"
      >
        <motion.span
          initial={false}
          animate={{ scale: shown ? [0.85, 1.05, 1] : 1 }}
          transition={TICK}
          className={cn(
            "flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 transition-colors v2:h-6 v2:w-6",
            shown ? "border-health bg-health text-on-accent" : "border-ink-faint/60 bg-surface",
          )}
        >
          {shown ? <Check size={14} strokeWidth={3} aria-hidden /> : null}
        </motion.span>
      </button>
      <FormMessage state={state} />
    </form>
  );
}
