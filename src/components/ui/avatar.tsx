import { cn } from "@/lib/cn";
import { TONE_CLASSES, toneFor } from "./tones";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0]![0]}${parts[parts.length - 1]![0]}` : (parts[0] ?? "?").slice(0, 1);
  return letters.toUpperCase();
}

const SIZES = {
  xs: "h-7 w-7 text-[0.625rem]",
  sm: "h-9 w-9 text-badge",
  md: "h-11 w-11 text-meta",
  lg: "h-14 w-14 text-base",
} as const;

/**
 * Avatar rond aux initiales, avec l'anneau de couleur attribué à la personne.
 * (Pas de photo en V1 : l'envoi d'images n'existe pas encore.)
 */
export function Avatar({
  id,
  name,
  size = "md",
  className,
  decorative = false,
}: {
  id: string;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
  /** À mettre quand le nom est déjà écrit à côté : l'avatar n'est alors pas relu par les lecteurs d'écran. */
  decorative?: boolean;
}) {
  const tone = TONE_CLASSES[toneFor(id)];
  return (
    <span
      title={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-surface font-semibold ring-2",
        // V2 : anneau plus épais, initiales plus marquées.
        "v2:font-bold v2:ring-[2.5px]",
        tone.badge,
        tone.ring,
        SIZES[size],
        className,
      )}
    >
      <span aria-hidden>{initials(name)}</span>
      {decorative ? null : <span className="sr-only">{name}</span>}
    </span>
  );
}

/** Petite pile d'avatars (responsables d'un événement…). */
export function AvatarStack({ people, size = "xs" }: { people: { id: string; name: string }[]; size?: keyof typeof SIZES }) {
  if (people.length === 0) return null;
  return (
    <span className="flex -space-x-2">
      {people.slice(0, 3).map((p) => (
        <Avatar key={p.id} id={p.id} name={p.name} size={size} />
      ))}
    </span>
  );
}
