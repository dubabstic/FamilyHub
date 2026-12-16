"use client";

import { Minus, Plus } from "@/components/icons";
import { cn } from "@/lib/cn";

/** Compteur − / + à gros boutons (utilisable au pouce) ; la valeur part aussi dans un champ caché. */
export function Stepper({
  label,
  name,
  value,
  onChange,
  min = 0,
  max = 100,
  className,
}: {
  label: string;
  name?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  className?: string;
}) {
  const set = (next: number) => onChange(Math.max(min, Math.min(max, next)));
  const button =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:bg-muted disabled:opacity-40";
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-meta font-medium text-ink-soft v2:font-semibold v2:text-ink">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" className={button} onClick={() => set(value - 1)} disabled={value <= min} aria-label={`${label} : une de moins`}>
          <Minus size={18} aria-hidden />
        </button>
        <output aria-live="polite" className="min-w-10 text-center text-h2 font-bold text-ink tabular-nums">
          {value}
        </output>
        <button type="button" className={button} onClick={() => set(value + 1)} disabled={value >= max} aria-label={`${label} : une de plus`}>
          <Plus size={18} aria-hidden />
        </button>
      </div>
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </div>
  );
}
