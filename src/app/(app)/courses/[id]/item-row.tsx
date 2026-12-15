"use client";

import { Check } from "lucide-react";
import { useActionState, useOptimistic } from "react";
import { FormMessage } from "@/components/ui/form";
import { cn } from "@/lib/cn";
import { toggleItemAction } from "@/modules/shopping/actions";

/** Case à cocher ronde d'un article : un clic coche ou décoche immédiatement (affichage optimiste). */
export function ItemCheckbox({
  id,
  checked,
  label,
  detail,
}: {
  id: string;
  checked: boolean;
  label: string;
  detail?: string;
}) {
  const [shown, setShown] = useOptimistic(checked);
  const [state, formAction] = useActionState(async (prev: Awaited<ReturnType<typeof toggleItemAction>>, formData: FormData) => {
    setShown(!checked);
    return toggleItemAction(prev, formData);
  }, null);
  return (
    <form action={formAction} className="flex min-w-0 flex-1 flex-col">
      <input type="hidden" name="id" value={`${id}:${checked ? 0 : 1}`} />
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <span className="relative flex h-[22px] w-[22px] shrink-0 items-center justify-center">
          <input
            type="checkbox"
            className="peer h-[22px] w-[22px] cursor-pointer appearance-none rounded-full border-2 border-ink-faint/60 bg-surface transition-colors checked:border-health checked:bg-health"
            checked={shown}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
          />
          <Check
            size={14}
            strokeWidth={3}
            className="pointer-events-none absolute hidden text-on-accent peer-checked:block"
            aria-hidden
          />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className={cn("text-sm font-medium", shown ? "text-ink-faint line-through" : "text-ink")}>{label}</span>
          {detail ? <span className="text-meta text-ink-faint">{detail}</span> : null}
        </span>
      </label>
      <FormMessage state={state} />
    </form>
  );
}
