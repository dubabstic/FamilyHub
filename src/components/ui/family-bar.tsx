import { Plus } from "@/components/icons";
import { cn } from "@/lib/cn";
import { Avatar } from "./avatar";
import { PressLink } from "./press";

/** `badge` : petit rôle affiché sous le prénom en V2 (Parent, Enfant…). */
export type FamilyPerson = { id: string; name: string; badge?: string };

/**
 * Barre des membres du foyer (parents et enfants).
 * Un appui sur une personne filtre ; un second appui revient à « Toute la famille ».
 * Sans `hrefFor`, la barre est simplement affichée (pas de filtre).
 */
export function FamilyBar({
  people,
  activeId,
  hrefFor,
  addHref,
  onDark = false,
}: {
  people: FamilyPerson[];
  activeId?: string | null;
  hrefFor?: (id: string | null) => string;
  addHref?: string;
  onDark?: boolean;
}) {
  const label = onDark ? "text-on-accent/80" : "text-ink-soft";
  return (
    <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pt-1 pb-2">
      {people.map((person) => {
        const active = activeId === person.id;
        const content = (
          <>
            <Avatar
              id={person.id}
              name={person.name}
              decorative
              className={cn("v2:h-13 v2:w-13 v2:text-sm", active && "-translate-y-0.5 ring-accent shadow-accent")}
            />
            <span className={cn("max-w-14 truncate text-badge font-medium v2:font-semibold", active ? "text-accent" : label)}>
              {person.name.split(" ")[0]}
            </span>
            {person.badge ? (
              <span
                className={cn(
                  "-mt-1 hidden rounded-full px-1.5 py-px text-[0.5625rem] font-bold tracking-[0.06em] uppercase v2:inline",
                  onDark ? "bg-on-accent/12 text-on-accent/80" : "bg-muted text-ink-soft",
                )}
              >
                {person.badge}
              </span>
            ) : null}
          </>
        );
        return hrefFor ? (
          <PressLink
            key={person.id}
            href={hrefFor(active ? null : person.id)}
            aria-pressed={active}
            className="flex shrink-0 flex-col items-center gap-1.5"
            scroll={false}
          >
            {content}
          </PressLink>
        ) : (
          <div key={person.id} className="flex shrink-0 flex-col items-center gap-1.5">
            {content}
          </div>
        );
      })}
      {addHref ? (
        <PressLink href={addHref} className="flex shrink-0 flex-col items-center gap-1.5">
          <span
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed v2:h-13 v2:w-13",
              onDark ? "border-on-accent/40 text-on-accent" : "border-line bg-surface text-ink-soft",
            )}
          >
            <Plus size={18} aria-hidden />
          </span>
          <span className={cn("text-badge font-medium", label)}>Ajouter</span>
        </PressLink>
      ) : null}
    </div>
  );
}
