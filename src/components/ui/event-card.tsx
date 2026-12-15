import type { LucideIcon } from "lucide-react";
import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AvatarStack } from "./avatar";
import { PressLink } from "./press";
import { TONE_CLASSES, type Tone } from "./tones";

/** Badge carré arrondi 40×40 : fond pastel + icône de la catégorie. */
export function IconBadge({ icon: Icon, tone, size = "md" }: { icon: LucideIcon; tone: Tone; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl",
        size === "md" ? "h-10 w-10" : "h-12 w-12",
        TONE_CLASSES[tone].badge,
      )}
    >
      <Icon size={20} aria-hidden />
    </span>
  );
}

/** Carte d'agenda ou d'activité : badge, titre + horaire/lieu, responsables. */
export function EventCard({
  href,
  icon,
  tone,
  title,
  meta,
  location,
  people = [],
  aside,
}: {
  href?: string;
  icon: LucideIcon;
  tone: Tone;
  title: string;
  meta?: ReactNode;
  location?: string | null;
  people?: { id: string; name: string }[];
  aside?: ReactNode;
}) {
  const body = (
    <>
      <IconBadge icon={icon} tone={tone} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-h3 font-semibold text-ink">{title}</span>
        {meta ? <span className="text-meta font-medium text-ink-soft">{meta}</span> : null}
        {location ? (
          <span className="flex items-center gap-1 truncate text-meta text-ink-soft">
            <MapPin size={12} aria-hidden className="shrink-0" />
            <span className="truncate">{location}</span>
          </span>
        ) : null}
      </span>
      {aside ?? <AvatarStack people={people} />}
    </>
  );
  const className =
    "flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-card transition-colors";
  return href ? (
    <PressLink href={href} className={cn(className, "hover:border-accent/40")}>
      {body}
    </PressLink>
  ) : (
    <div className={className}>{body}</div>
  );
}
