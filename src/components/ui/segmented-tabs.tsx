import Link from "next/link";
import { cn } from "@/lib/cn";

/** Onglets internes en pilule ; chaque onglet est un lien (l'état vit dans l'adresse). */
export function SegmentedTabs({
  tabs,
  active,
  label,
}: {
  tabs: { key: string; label: string; href: string; count?: number }[];
  active: string;
  label: string;
}) {
  return (
    <nav aria-label={label} className="flex rounded-full bg-muted p-1">
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-meta font-semibold transition-colors",
              isActive ? "bg-accent text-on-accent shadow-accent" : "text-ink-soft hover:text-ink",
            )}
          >
            {tab.label}
            {tab.count !== undefined ? (
              <span className={cn("text-badge", isActive ? "text-on-accent/80" : "text-ink-faint")}>{tab.count}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
