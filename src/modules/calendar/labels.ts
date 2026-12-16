import type { EventType } from "./schema";

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  activity: "Activité des enfants",
  outing: "Sortie des adultes",
  family: "En famille",
  medical: "Médical",
  personal: "Personnel",
};

export const EVENT_FIELD_LABELS = {
  title: "Titre",
  type: "Catégorie",
  startDate: "Date",
  startTime: "Heure de début",
  endDate: "Date de fin",
  endTime: "Heure de fin",
  location: "Lieu",
  notes: "Notes",
};
