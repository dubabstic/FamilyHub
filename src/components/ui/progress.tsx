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
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-line" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          className={tone === "health" ? "stroke-health" : "stroke-accent"}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading text-lg font-bold text-ink">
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
      className={cn("h-2 w-full overflow-hidden rounded-full bg-line", className)}
    >
      <div
        className={cn("h-full rounded-full", tone === "health" ? "bg-health" : "bg-accent")}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  );
}
