"use client";

import { useActionState, useState } from "react";
import { Button, FormMessage } from "@/components/ui/form";
import { servePortionAction } from "@/modules/batch/actions";
import { MEAL_SLOT_LABELS } from "@/modules/meals/labels";
import { MEAL_SLOTS } from "@/modules/meals/validation";

/** « Servir 1 portion » + case « Ajouter au planning d'aujourd'hui » (cochée par défaut, choix de Simon). */
export function ServeForm({
  lotId,
  today,
  defaultSlot,
  disabled,
}: {
  lotId: string;
  today: string;
  defaultSlot: (typeof MEAL_SLOTS)[number];
  disabled?: boolean;
}) {
  const [state, formAction, pending] = useActionState(servePortionAction, null);
  const [addToPlan, setAddToPlan] = useState(true);
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={lotId} />
      <input type="hidden" name="day" value={today} />
      <div className="flex min-h-11 items-center gap-2 text-sm text-ink">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            name="addToPlan"
            checked={addToPlan}
            onChange={(e) => setAddToPlan(e.target.checked)}
            className="h-5 w-5 rounded"
          />
          Ajouter au planning d&apos;aujourd&apos;hui
        </label>
        <label className="sr-only" htmlFor={`slot-${lotId}`}>
          Moment
        </label>
        <select
          id={`slot-${lotId}`}
          name="slot"
          defaultValue={defaultSlot}
          disabled={!addToPlan}
          className="ml-auto min-h-9 rounded-full border border-line bg-surface px-3 text-meta font-semibold text-ink disabled:opacity-40"
        >
          {MEAL_SLOTS.map((slot) => (
            <option key={slot} value={slot}>
              {MEAL_SLOT_LABELS[slot]}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={pending || disabled} className="w-full">
        {pending ? "…" : "Servir 1 portion"}
      </Button>
      <FormMessage state={state} />
      {state?.ok && !pending ? (
        <p role="status" className="text-meta font-medium text-health">
          Portion servie{addToPlan ? " et ajoutée au planning" : ""}.
        </p>
      ) : null}
    </form>
  );
}
