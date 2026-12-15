"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/ui/form";
import { toggleItemAction } from "@/modules/shopping/actions";

/** Case à cocher d'un article : un clic coche ou décoche immédiatement. */
export function ItemCheckbox({ id, checked, label }: { id: string; checked: boolean; label: string }) {
  const [state, formAction, pending] = useActionState(toggleItemAction, null);
  return (
    <form action={formAction} className="flex flex-col">
      <input type="hidden" name="id" value={`${id}:${checked ? 0 : 1}`} />
      <label className="flex cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={checked}
          disabled={pending}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        />
        <span className={checked ? "text-neutral-500 line-through" : ""}>{label}</span>
      </label>
      <FormMessage state={state} />
    </form>
  );
}
