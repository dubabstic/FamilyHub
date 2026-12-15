"use client";

import { useActionState, useOptimistic } from "react";
import { FormMessage } from "@/components/ui/form";
import { toggleItemAction } from "@/modules/shopping/actions";

/** Case à cocher d'un article : un clic coche ou décoche immédiatement (affichage optimiste). */
export function ItemCheckbox({ id, checked, label }: { id: string; checked: boolean; label: string }) {
  const [shown, setShown] = useOptimistic(checked);
  const [state, formAction] = useActionState(async (prev: Awaited<ReturnType<typeof toggleItemAction>>, formData: FormData) => {
    setShown(!checked);
    return toggleItemAction(prev, formData);
  }, null);
  return (
    <form action={formAction} className="flex flex-col">
      <input type="hidden" name="id" value={`${id}:${checked ? 0 : 1}`} />
      <label className="flex cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={shown}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        />
        <span className={shown ? "text-neutral-500 line-through" : ""}>{label}</span>
      </label>
      <FormMessage state={state} />
    </form>
  );
}
