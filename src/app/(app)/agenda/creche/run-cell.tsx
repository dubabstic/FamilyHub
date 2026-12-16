"use client";

import { Plus } from "@/components/icons";
import { useOptimistic, useState, useTransition } from "react";
import { Avatar } from "@/components/ui/avatar";
import { PressButton } from "@/components/ui/press";
import { cn } from "@/lib/cn";
import { setRunAction } from "@/modules/childcare/actions";
import type { ChildcareRunKind } from "@/modules/childcare/schema";

type Person = { id: string; name: string };

/** Une case du tableau : chaque appui passe à la personne suivante, puis à vide. */
export function RunCell({
  childId,
  day,
  kind,
  memberId,
  members,
  label,
  readOnly,
}: {
  childId: string;
  day: string;
  kind: ChildcareRunKind;
  memberId: string | null;
  members: Person[];
  /** Ex. « Déposer Tom, lundi 15 décembre ». */
  label: string;
  readOnly: boolean;
}) {
  const [shown, setShown] = useOptimistic(memberId);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const index = members.findIndex((m) => m.id === shown);
  const person = members[index];

  function next() {
    const nextId = members[index + 1]?.id ?? null;
    startTransition(async () => {
      setShown(nextId);
      const result = await setRunAction({ childId, day, kind, memberId: nextId });
      startTransition(() => setError(result.ok ? null : result.message));
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <PressButton
        type="button"
        onClick={next}
        disabled={readOnly}
        aria-label={`${label} : ${person?.name ?? "personne"}`}
        className={cn(
          "flex min-h-20 w-full flex-col items-center justify-center gap-1.5 rounded-xl border px-1 py-2 transition-colors",
          person ? "border-line bg-surface" : "border-dashed border-line bg-muted",
          !readOnly && "hover:border-accent/40",
        )}
      >
        {person ? (
          <>
            <Avatar id={person.id} name={person.name} size="sm" decorative />
            <span className="max-w-full truncate text-badge font-semibold text-ink">{person.name.split(" ")[0]}</span>
          </>
        ) : (
          <Plus size={18} aria-hidden className="text-ink-faint" />
        )}
      </PressButton>
      {error ? (
        <p role="alert" className="text-badge font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
