import { ChevronLeft, ChevronRight } from "@/components/icons";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatMonth, formatWeekday } from "@/lib/dates";
import { capitalize } from "@/lib/format";
import { TONE_CLASSES, type Tone } from "./tones";

const SHORT_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MAX_TITLES = 2;
const MAX_DOTS = 3;

export type MonthItem = { id: string; title: string; tone: Tone };

/**
 * Mois entier : des points de couleur sur téléphone, les titres dès que la place le permet.
 * Un appui sur un jour le sélectionne (son détail s'affiche sous la grille).
 */
export function MonthGrid({
  days,
  month,
  activeDay,
  today,
  itemsFor,
  hrefFor,
  previousHref,
  nextHref,
}: {
  days: string[];
  /** Un jour quelconque du mois affiché (AAAA-MM-JJ). */
  month: string;
  activeDay: string;
  today: string;
  itemsFor: (day: string) => MonthItem[];
  hrefFor: (day: string) => string;
  previousHref: string;
  nextHref: string;
}) {
  const arrow = "shrink-0 rounded-full p-2 text-ink-soft hover:bg-muted hover:text-ink";
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <Link href={previousHref} scroll={false} aria-label="Mois précédent" className={arrow}>
          <ChevronLeft size={18} aria-hidden />
        </Link>
        <h2 className="text-h2 font-semibold text-ink">{capitalize(formatMonth(month))}</h2>
        <Link href={nextHref} scroll={false} aria-label="Mois suivant" className={arrow}>
          <ChevronRight size={18} aria-hidden />
        </Link>
      </div>
      <div aria-hidden className="grid grid-cols-7 gap-1 text-center text-badge font-medium text-ink-soft">
        {SHORT_DAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const items = itemsFor(day);
          const active = day === activeDay;
          const outside = day.slice(0, 7) !== month.slice(0, 7);
          const count = items.length === 0 ? "rien de prévu" : `${items.length} événement${items.length > 1 ? "s" : ""}`;
          return (
            <li key={day} className="min-w-0">
              <Link
                href={hrefFor(day)}
                scroll={false}
                aria-current={active ? "date" : undefined}
                aria-label={`${capitalize(formatWeekday(day))}, ${count}`}
                className={cn(
                  "flex h-full min-h-12 flex-col items-center gap-1 rounded-xl border p-1 transition-colors sm:min-h-24 sm:items-stretch",
                  active ? "border-accent bg-accent-soft" : "border-transparent hover:bg-muted",
                  outside && !active && "opacity-50",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-meta font-semibold",
                    day === today ? "bg-accent text-on-accent" : "text-ink",
                  )}
                >
                  {Number(day.slice(8, 10))}
                </span>
                <span className="flex gap-0.5 sm:hidden">
                  {items.slice(0, MAX_DOTS).map((item) => (
                    <span key={item.id} className={cn("h-1.5 w-1.5 rounded-full", TONE_CLASSES[item.tone].bar)} />
                  ))}
                </span>
                <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
                  {items.slice(0, MAX_TITLES).map((item) => (
                    <span
                      key={item.id}
                      className={cn("truncate rounded-md px-1.5 py-0.5 text-badge font-medium", TONE_CLASSES[item.tone].badge)}
                    >
                      {item.title}
                    </span>
                  ))}
                  {items.length > MAX_TITLES ? (
                    <span className="px-1.5 text-badge font-medium text-ink-soft">+{items.length - MAX_TITLES}</span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
