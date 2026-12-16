import {
  Baby,
  BookOpen,
  CalendarHeart,
  Eye,
  HeartPulse,
  type AppIcon,
  Shapes,
  ShieldAlert,
  Sparkles,
  User,
  Utensils,
} from "@/components/icons";
import type { EventType } from "@/modules/calendar/schema";
import type { ChildEntryKind } from "@/modules/children/schema";
import type { Tone } from "./tones";

/** Icône et couleur de chaque type d'événement de l'agenda. */
export const EVENT_STYLE: Record<EventType, { icon: AppIcon; tone: Tone }> = {
  medical: { icon: HeartPulse, tone: "health" },
  family: { icon: CalendarHeart, tone: "family" },
  activity: { icon: Shapes, tone: "kids" },
  personal: { icon: User, tone: "school" },
  outing: { icon: Sparkles, tone: "outing" },
};

/** Icône et couleur des informations du suivi d'un enfant. */
export const ENTRY_STYLE: Record<ChildEntryKind, { icon: AppIcon; tone: Tone }> = {
  key_info: { icon: ShieldAlert, tone: "health" },
  observation: { icon: Eye, tone: "school" },
  note: { icon: BookOpen, tone: "kids" },
};

export const MEAL_STYLE = { icon: Utensils, tone: "meals" as Tone };
export const CHILD_STYLE = { icon: Baby, tone: "kids" as Tone };
