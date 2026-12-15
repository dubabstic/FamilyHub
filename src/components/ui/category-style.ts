import {
  Baby,
  BookOpen,
  CalendarHeart,
  Eye,
  HeartPulse,
  type LucideIcon,
  Shapes,
  ShieldAlert,
  User,
  Utensils,
} from "lucide-react";
import type { EventType } from "@/modules/calendar/schema";
import type { ChildEntryKind } from "@/modules/children/schema";
import type { Tone } from "./tones";

/** Icône et couleur de chaque type d'événement de l'agenda. */
export const EVENT_STYLE: Record<EventType, { icon: LucideIcon; tone: Tone }> = {
  medical: { icon: HeartPulse, tone: "health" },
  family: { icon: CalendarHeart, tone: "family" },
  activity: { icon: Shapes, tone: "kids" },
  personal: { icon: User, tone: "school" },
};

/** Icône et couleur des informations du suivi d'un enfant. */
export const ENTRY_STYLE: Record<ChildEntryKind, { icon: LucideIcon; tone: Tone }> = {
  key_info: { icon: ShieldAlert, tone: "health" },
  observation: { icon: Eye, tone: "school" },
  note: { icon: BookOpen, tone: "kids" },
};

export const MEAL_STYLE = { icon: Utensils, tone: "meals" as Tone };
export const CHILD_STYLE = { icon: Baby, tone: "kids" as Tone };
