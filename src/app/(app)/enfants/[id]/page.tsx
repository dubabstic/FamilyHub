import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Empty, Field, PageTitle, Select, TextArea } from "@/components/ui/form";
import { formatAge, formatDay, todayIn } from "@/lib/dates";
import {
  addEntryAction,
  deleteChildAction,
  deleteEntryAction,
  updateChildAction,
} from "@/modules/children/actions";
import { CHILD_FIELD_LABELS, ENTRY_KIND_LABELS } from "@/modules/children/labels";
import { getChild, listEntries } from "@/modules/children/service";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";

const KIND_OPTIONS = Object.entries(ENTRY_KIND_LABELS).map(([value, label]) => ({ value, label }));

export default async function ChildPage({ params }: PageProps<"/enfants/[id]">) {
  const { id } = await params;
  const ctx = await getHouseholdContext();
  const kid = await getChild(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const entries = await listEntries(ctx, kid.id);
  const today = todayIn(ctx.timezone);
  const canWrite = can(ctx.role, "content.write");

  return (
    <>
      <Link href="/enfants" className="text-sm underline">
        ← Enfants
      </Link>
      <PageTitle>{kid.firstName}</PageTitle>
      <p className="text-sm text-neutral-700">
        {formatAge(kid.birthDate, new Date(`${today}T12:00:00`))} · né·e le {formatDay(kid.birthDate)}
      </p>
      {kid.notes ? <p className="whitespace-pre-line">{kid.notes}</p> : null}

      <Card title="Historique">
        {entries.length === 0 ? (
          <Empty>Aucune information pour l&apos;instant.</Empty>
        ) : (
          <ul className="flex flex-col divide-y divide-neutral-200">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-start justify-between gap-3 py-2">
                <div className="flex flex-col">
                  <span className="text-sm text-neutral-600">
                    {formatDay(entry.occurredOn)} · {ENTRY_KIND_LABELS[entry.kind]}
                    {entry.authorName ? ` · ${entry.authorName}` : ""}
                  </span>
                  <span className="font-medium">{entry.title}</span>
                  {entry.body ? <span className="whitespace-pre-line text-sm">{entry.body}</span> : null}
                </div>
                {canWrite ? <ActionButton action={deleteEntryAction} id={entry.id} label="Supprimer" /> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {canWrite ? (
        <>
          <Card title="Ajouter une information">
            <ActionForm action={addEntryAction} submitLabel="Ajouter" labels={CHILD_FIELD_LABELS} resetOnSuccess>
              <input type="hidden" name="childId" value={kid.id} />
              <Select label="Type" name="kind" options={KIND_OPTIONS} defaultValue="note" />
              <Field label="Titre" name="title" required maxLength={120} placeholder="Ex. allergie aux arachides" />
              <TextArea label="Détails (facultatif)" name="body" maxLength={5000} />
              <Field label="Date" name="occurredOn" type="date" required defaultValue={today} />
            </ActionForm>
          </Card>

          <Card title="Modifier le profil">
            <ActionForm action={updateChildAction} submitLabel="Enregistrer" labels={CHILD_FIELD_LABELS}>
              <input type="hidden" name="id" value={kid.id} />
              <Field label="Prénom" name="firstName" required maxLength={60} defaultValue={kid.firstName} />
              <Field
                label="Date de naissance"
                name="birthDate"
                type="date"
                required
                max={today}
                defaultValue={kid.birthDate}
              />
              <TextArea label="Notes générales" name="notes" maxLength={2000} defaultValue={kid.notes ?? ""} />
            </ActionForm>
            <div className="flex items-center justify-between gap-3 border-t border-neutral-200 pt-3 text-sm">
              <span>Supprimer {kid.firstName} et tout son historique :</span>
              <ActionButton action={deleteChildAction} id={kid.id} label="Supprimer" />
            </div>
          </Card>
        </>
      ) : null}
    </>
  );
}
