import { ChevronLeft, ChevronRight } from "@/components/icons";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { PillGroup, PillLink } from "./sliding-pill";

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
        <PillGroup id="jour-actif" active={activeDay}>
          {days.map((day, index) => (
            <li key={day}>
              <PillLink
                value={day}
                current="date"
                href={hrefFor(day)}
                scroll={false}
                pillClassName="rounded-2xl bg-accent shadow-accent"
                className="flex flex-col items-center gap-0.5 rounded-2xl py-2 text-ink transition-colors not-data-active:hover:bg-surface data-active:text-on-accent"
              >
                <span className="text-badge font-medium text-ink-soft group-data-active:text-on-accent/90 v2:text-[0.625rem] v2:font-bold v2:tracking-[0.08em] v2:uppercase">
                  {SHORT_DAYS[index]}
                </span>
                <span
                  className={cn("text-sm font-semibold tabular-nums v2:text-lg v2:leading-6 v2:font-bold", day === today && "text-accent group-data-active:text-on-accent")}
                >
                  {Number(day.slice(8, 10))}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "h-1 w-1 rounded-full v2:h-1.5 v2:w-1.5",
                    marked.includes(day) ? "bg-accent group-data-active:bg-on-accent" : "bg-transparent",
                  )}
                />
              </PillLink>
            </li>
          ))}
        </PillGroup>
      </ol>
      <Link href={nextHref} scroll={false} aria-label="Semaine suivante" className="shrink-0 rounded-full p-1.5 text-ink-faint hover:bg-muted hover:text-ink">
        <ChevronRight size={18} aria-hidden />
      </Link>
    </div>
  );
}
