import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

const SHORT_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

/** Sélecteur de semaine : 7 pilules (Lun 17 → Dim 23), le jour actif en corail. */
export function WeekStrip({
  days,
  activeDay,
  today,
  hrefFor,
  previousHref,
  nextHref,
  marked = [],
}: {
  days: string[];
  activeDay: string;
  today: string;
  hrefFor: (day: string) => string;
  previousHref: string;
  nextHref: string;
  /** Jours qui contiennent quelque chose (petit point). */
  marked?: string[];
}) {
  return (
    <div className="flex items-center gap-1">
      <Link href={previousHref} scroll={false} aria-label="Semaine précédente" className="shrink-0 rounded-full p-1.5 text-ink-faint hover:bg-muted hover:text-ink">
        <ChevronLeft size={18} aria-hidden />
      </Link>
      <ol className="grid flex-1 grid-cols-7 gap-1">
        {days.map((day, index) => {
          const active = day === activeDay;
          return (
            <li key={day}>
              <Link
                href={hrefFor(day)}
                scroll={false}
                aria-current={active ? "date" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-2xl py-2 transition-colors",
                  active ? "bg-accent text-on-accent shadow-accent" : "text-ink hover:bg-surface",
                )}
              >
                <span className={cn("text-badge font-medium", active ? "text-on-accent/90" : "text-ink-soft")}>
                  {SHORT_DAYS[index]}
                </span>
                <span className={cn("text-sm font-semibold", day === today && !active && "text-accent")}>
                  {Number(day.slice(8, 10))}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "h-1 w-1 rounded-full",
                    marked.includes(day) ? (active ? "bg-on-accent" : "bg-accent") : "bg-transparent",
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ol>
      <Link href={nextHref} scroll={false} aria-label="Semaine suivante" className="shrink-0 rounded-full p-1.5 text-ink-faint hover:bg-muted hover:text-ink">
        <ChevronRight size={18} aria-hidden />
      </Link>
    </div>
  );
}
