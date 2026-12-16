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
        size === "md" ? "h-10 w-10 v2:h-[46px] v2:w-[46px]" : "h-12 w-12 v2:h-[54px] v2:w-[54px]",
        "v2:rounded-2xl",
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
      {/* V2 : barre de couleur de la catégorie sur le bord gauche. */}
      <span aria-hidden className={cn("absolute inset-y-3 left-0 hidden w-1 rounded-r-full v2:block", TONE_CLASSES[tone].bar)} />
      <IconBadge icon={icon} tone={tone} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-h3 font-semibold text-ink">{title}</span>
        {meta ? <span className="text-meta font-medium text-ink-soft v2:font-semibold v2:text-ink">{meta}</span> : null}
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
    "relative flex items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-3.5 shadow-card transition-colors v2:gap-3.5 v2:rounded-[1.25rem] v2:py-4 v2:pr-4 v2:pl-5";
  return href ? (
    <PressLink href={href} className={cn(className, "hover:border-accent/40")}>
      {body}
    </PressLink>
  ) : (
    <div className={className}>{body}</div>
  );
}
