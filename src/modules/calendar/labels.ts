import type { EventType } from "./schema";

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  family: "Familial",
  personal: "Personnel",
  medical: "Médical",
  activity: "Activité",
};

export const EVENT_FIELD_LABELS = {
  title: "Titre",
  type: "Type",
  startDate: "Date",
  startTime: "Heure de début",
  endDate: "Date de fin",
  endTime: "Heure de fin",
  location: "Lieu",
  notes: "Notes",
};
