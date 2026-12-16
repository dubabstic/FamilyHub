import { cn } from "@/lib/cn";

/** Anneau de progression doux, avec le pourcentage (ou un libellé) au centre. */
export function ProgressRing({
  value,
  label,
  size = 88,
  tone = "health",
}: {
  value: number;
  label?: string;
  size?: number;
  tone?: "health" | "accent";
}) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {/* V2 : anneau plus épais (10) ; overflow-visible pour ne pas rogner le trait. */}
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-line v2:[stroke-width:10] v2:stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          className={cn(tone === "health" ? "stroke-health" : "stroke-accent", "v2:[stroke-width:10]")}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading text-lg font-bold text-ink tabular-nums v2:text-[1.375rem] v2:font-extrabold v2:tracking-tight">
        {label ?? `${Math.round(ratio * 100)}%`}
      </span>
    </div>
  );
}

export function ProgressBar({ value, tone = "health", className }: { value: number; tone?: "health" | "accent"; className?: string }) {
  const ratio = Math.max(0, Math.min(1, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-line",
        // V2 : barre segmentée (10 segments).
        "v2:bg-muted v2:[mask-image:repeating-linear-gradient(90deg,#000_0_calc(10%-3px),transparent_calc(10%-3px)_10%)]",
        className,
      )}
    >
      <div
        className={cn("h-full rounded-full", tone === "health" ? "bg-health" : "bg-accent")}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  );
}
