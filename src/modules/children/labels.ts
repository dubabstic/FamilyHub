import type { ChildEntryKind } from "./schema";

export const CHILD_FIELD_LABELS = {
  firstName: "Prénom",
  birthDate: "Date de naissance",
  notes: "Notes",
  kind: "Type",
  title: "Titre",
  body: "Détails",
  occurredOn: "Date",
};

export const ENTRY_KIND_LABELS: Record<ChildEntryKind, string> = {
  key_info: "Info clé",
  note: "Note",
  observation: "Observation",
};
