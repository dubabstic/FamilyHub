"use client";

import { Check } from "@/components/icons";
import { motion } from "motion/react";
import { useActionState, useOptimistic, useTransition } from "react";
import { FormMessage } from "@/components/ui/form";
import { TICK } from "@/components/ui/motion-tokens";
import { cn } from "@/lib/cn";
import { toggleItemAction } from "@/modules/shopping/actions";

/** Case à cocher ronde d'un article : un clic coche ou décoche immédiatement (affichage optimiste). */
export function ItemCheckbox({
  id,
  checked,
  quantity,
  name,
  detail,
}: {
  id: string;
  checked: boolean;
  /** « 2 », « 500 g » : affiché en gras devant le nom. */
  quantity: string;
  name: string;
  detail?: string;
}) {
  const [shown, setShown] = useOptimistic(checked);
  const [, startTransition] = useTransition();
  const [state, formAction] = useActionState(toggleItemAction, null);
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        // Envoi « à la main » : sinon React vide le formulaire ensuite et la case se décoche à l'écran.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => {
          setShown(!checked);
          formAction(data);
        });
      }}
      className="flex min-w-0 flex-1 flex-col"
    >
      <input type="hidden" name="id" value={`${id}:${checked ? 0 : 1}`} />
      <label className="flex min-h-10 cursor-pointer items-center gap-3">
        <motion.span
          initial={false}
          animate={{ scale: shown ? [0.85, 1.05, 1] : 1 }}
          transition={TICK}
          className="relative flex h-[22px] w-[22px] shrink-0 items-center justify-center v2:h-6 v2:w-6"
        >
          <input
            type="checkbox"
            className="peer h-[22px] w-[22px] cursor-pointer appearance-none rounded-full border-2 border-ink-faint/60 bg-surface transition-colors checked:border-health checked:bg-health v2:h-6 v2:w-6 v2:rounded-lg"
            checked={shown}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          />
          <Check
            size={14}
            strokeWidth={3}
            className="pointer-events-none absolute hidden text-on-accent peer-checked:block"
            aria-hidden
          />
        </motion.span>
        <span className={cn("min-w-0 flex-1 truncate text-sm", shown ? "text-ink-faint line-through" : "text-ink")}>
          {quantity ? <span className="font-semibold tabular-nums">{quantity} </span> : null}
          <span className="font-medium">{name}</span>
        </span>
        {detail ? <span className="shrink-0 text-meta text-ink-faint">{detail}</span> : null}
      </label>
      <FormMessage state={state} />
    </form>
  );
}
