import { PillGroup, PillLink } from "./sliding-pill";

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
      <PillGroup id={`onglets-${label}`} active={active}>
        {tabs.map((tab) => (
          <PillLink
            key={tab.key}
            value={tab.key}
            href={tab.href}
            scroll={false}
            pillClassName="rounded-full bg-accent shadow-accent"
            className="flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-meta font-semibold text-ink-soft transition-colors not-data-active:hover:text-ink data-active:text-on-accent"
          >
            {tab.label}
            {tab.count !== undefined ? (
              <span className="text-badge text-ink-faint group-data-active:text-on-accent/80">{tab.count}</span>
            ) : null}
          </PillLink>
        ))}
      </PillGroup>
    </nav>
  );
}
