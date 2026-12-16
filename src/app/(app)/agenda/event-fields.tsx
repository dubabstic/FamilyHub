import { CheckboxGroup, Field, Select, TextArea, Toggle } from "@/components/ui/form";
import { EVENT_TYPE_LABELS } from "@/modules/calendar/labels";
import { TypeGuesser } from "./type-guesser";

const TYPE_OPTIONS = Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => ({ value, label }));

export type EventDefaults = {
  title?: string;
  type?: string;
  allDay?: boolean;
  startDate: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  location?: string;
  notes?: string;
  assigneeIds?: string[];
  childIds?: string[];
};

/** Champs du formulaire d'événement (création et modification). */
export function EventFields({
  defaults,
  members,
  kids,
}: {
  defaults: EventDefaults;
  members: { value: string; label: string }[];
  kids: { value: string; label: string }[];
}) {
  return (
    <>
      <Field label="Titre" name="title" required maxLength={120} defaultValue={defaults.title} />
      <Select label="Catégorie" name="type" options={TYPE_OPTIONS} defaultValue={defaults.type ?? "family"} />
      {/* Nouvel événement : la catégorie suit le titre tant qu'on ne l'a pas choisie soi-même. */}
      {defaults.title ? null : <TypeGuesser />}
      <Toggle name="allDay" defaultChecked={defaults.allDay} label="Journée entière (les heures sont alors ignorées)" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" name="startDate" type="date" required defaultValue={defaults.startDate} />
        <Field label="Heure de début" name="startTime" type="time" defaultValue={defaults.startTime} />
        <Field label="Date de fin (facultatif)" name="endDate" type="date" defaultValue={defaults.endDate} />
        <Field label="Heure de fin (facultatif)" name="endTime" type="time" defaultValue={defaults.endTime} />
      </div>
      <Field label="Lieu (facultatif)" name="location" maxLength={200} defaultValue={defaults.location} />
      <TextArea label="Notes (facultatif)" name="notes" maxLength={2000} defaultValue={defaults.notes} />
      <CheckboxGroup label="Responsables" name="assigneeIds" options={members} defaultValues={defaults.assigneeIds} />
      <CheckboxGroup label="Enfants concernés" name="childIds" options={kids} defaultValues={defaults.childIds} />
    </>
  );
}
