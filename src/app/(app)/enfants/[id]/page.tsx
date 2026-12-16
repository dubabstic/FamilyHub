import { Cake, ChevronRight, Lock, Plus, X } from "@/components/icons";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Avatar } from "@/components/ui/avatar";
import { ENTRY_STYLE } from "@/components/ui/category-style";
import { IconBadge } from "@/components/ui/event-card";
import { Card, DangerRow, Disclosure, Empty, Field, PageTitle, RowList, TextArea } from "@/components/ui/form";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { V1Only, V2Only } from "@/components/ui-v2/version-only";
import { formatAge, formatDay, todayIn } from "@/lib/dates";
import { addEntryAction, deleteChildAction, deleteEntryAction, updateChildAction } from "@/modules/children/actions";
import { CHILD_FIELD_LABELS } from "@/modules/children/labels";
import type { ChildEntryKind } from "@/modules/children/schema";
import { getChild, listEntries } from "@/modules/children/service";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";

/** Les trois onglets de la fiche, et le type d'information que chacun regroupe. */
const TABS = {
  infos: { label: "Infos", kind: "key_info", empty: "Aucune info clé (allergie, traitement, contact…).", add: "Ajouter une info clé" },
  suivi: { label: "Suivi", kind: "observation", empty: "Aucune observation pour l'instant.", add: "Ajouter une observation" },
  notes: { label: "Notes", kind: "note", empty: "Aucune note pour l'instant.", add: "Ajouter une note" },
} as const satisfies Record<string, { label: string; kind: ChildEntryKind; empty: string; add: string }>;
type TabKey = keyof typeof TABS;

export default async function ChildPage({ params, searchParams }: PageProps<"/enfants/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  const ctx = await getHouseholdContext();
  const kid = await getChild(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const entries = await listEntries(ctx, kid.id);
  const today = todayIn(ctx.timezone);
  const canWrite = can(ctx.role, "content.write");
  const tab: TabKey = typeof query.onglet === "string" && query.onglet in TABS ? (query.onglet as TabKey) : "infos";
  const current = TABS[tab];
  const shown = entries.filter((e) => e.kind === current.kind);
  const style = ENTRY_STYLE[current.kind];

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle back={{ href: "/enfants", label: "Mes enfants" }}>{kid.firstName}</PageTitle>

      <V2Only>
        {/* V2 : carte héros de l'enfant + grille bento des infos */}
        <section className="flex flex-col gap-4 rounded-3xl bg-plum p-5 text-on-accent shadow-card">
          <div className="flex items-center gap-4">
            <Avatar id={kid.id} name={kid.firstName} decorative className="h-[72px] w-[72px] text-xl" />
            <div className="flex min-w-0 flex-col items-start gap-1.5">
              <span className="text-eyebrow font-bold tracking-[0.08em] text-on-accent/60 uppercase">Fiche enfant</span>
              <span className="font-heading text-[1.75rem] leading-none font-extrabold tracking-tight">{kid.firstName}</span>
              <span className="rounded-full bg-kids-soft px-2.5 py-0.5 text-badge font-bold text-kids">
                {formatAge(kid.birthDate, new Date(`${today}T12:00:00`))}
              </span>
            </div>
          </div>
          {kid.notes ? <p className="text-sm whitespace-pre-line text-on-accent/85">{kid.notes}</p> : null}
        </section>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Anniversaire", value: formatDay(kid.birthDate) },
            ...(Object.keys(TABS) as TabKey[]).map((key) => ({
              label: TABS[key].label === "Infos" ? "Infos clés" : TABS[key].label,
              value: String(entries.filter((e) => e.kind === TABS[key].kind).length),
            })),
          ].map((item) => (
            <div key={item.label} className="flex flex-col gap-1.5 rounded-3xl border border-line bg-surface p-4 shadow-card">
              <span className="text-eyebrow font-bold tracking-[0.08em] text-ink-faint uppercase">{item.label}</span>
              <span className="font-heading text-xl font-extrabold tracking-tight text-ink tabular-nums">{item.value}</span>
            </div>
          ))}
        </div>
      </V2Only>

      <V1Only>
      <Card>
        <div className="flex items-center gap-4">
          <Avatar id={kid.id} name={kid.firstName} size="lg" decorative />
          <div className="flex flex-col gap-1">
            <span className="font-heading text-h2 font-semibold text-ink">
              {formatAge(kid.birthDate, new Date(`${today}T12:00:00`))}
            </span>
            <span className="flex items-center gap-1.5 text-meta text-ink-soft">
              <Cake size={14} aria-hidden /> Né·e le {formatDay(kid.birthDate)}
            </span>
          </div>
        </div>
        {kid.notes ? <p className="text-sm whitespace-pre-line text-ink">{kid.notes}</p> : null}
      </Card>
      </V1Only>

      {can(ctx.role, "documents.read") ? (
        <Link
          href={`/enfants/${kid.id}/documents`}
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card hover:bg-muted v2:rounded-3xl"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
            <Lock size={18} aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-h3 font-semibold text-ink">Documents</span>
            <span className="text-meta text-ink-soft">Carte ISI+, mutuelle, vaccins… protégés par mot de passe</span>
          </span>
          <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-faint" />
        </Link>
      ) : null}

      <SegmentedTabs
        label="Fiche de l'enfant"
        active={tab}
        tabs={(Object.keys(TABS) as TabKey[]).map((key) => ({
          key,
          label: TABS[key].label,
          href: `/enfants/${kid.id}${key === "infos" ? "" : `?onglet=${key}`}`,
          count: entries.filter((e) => e.kind === TABS[key].kind).length || undefined,
        }))}
      />

      <Card className="py-1">
        {shown.length === 0 ? (
          <Empty>{current.empty}</Empty>
        ) : (
          <RowList>
            {shown.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3 py-3">
                <IconBadge icon={style.icon} tone={style.tone} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-h3 font-semibold text-ink">{entry.title}</span>
                  <span className="text-meta text-ink-soft">
                    {formatDay(entry.occurredOn)}
                    {entry.authorName ? ` · ${entry.authorName}` : ""}
                  </span>
                  {entry.body ? <p className="pt-1 text-sm whitespace-pre-line text-ink">{entry.body}</p> : null}
                </div>
                {canWrite ? (
                  <ActionButton
                    action={deleteEntryAction}
                    id={entry.id}
                    label={`Supprimer « ${entry.title} »`}
                    icon={<X size={16} aria-hidden />}
                    iconOnly
                  />
                ) : null}
              </li>
            ))}
          </RowList>
        )}
      </Card>

      {canWrite ? (
        <>
          <Disclosure
            key={tab}
            summary={
              <>
                <Plus size={18} aria-hidden /> {current.add}
              </>
            }
          >
            <ActionForm action={addEntryAction} submitLabel="Ajouter" labels={CHILD_FIELD_LABELS} resetOnSuccess>
              <input type="hidden" name="childId" value={kid.id} />
              <input type="hidden" name="kind" value={current.kind} />
              <Field
                label="Titre"
                name="title"
                required
                maxLength={120}
                placeholder={tab === "infos" ? "Ex. allergie aux arachides" : undefined}
              />
              <TextArea label="Détails (facultatif)" name="body" maxLength={5000} />
              <Field label="Date" name="occurredOn" type="date" required defaultValue={today} />
            </ActionForm>
          </Disclosure>

          <Disclosure summary="Modifier le profil">
            <ActionForm action={updateChildAction} submitLabel="Enregistrer" labels={CHILD_FIELD_LABELS}>
              <input type="hidden" name="id" value={kid.id} />
              <Field label="Prénom" name="firstName" required maxLength={60} defaultValue={kid.firstName} />
              <Field label="Date de naissance" name="birthDate" type="date" required max={today} defaultValue={kid.birthDate} />
              <TextArea label="Notes générales" name="notes" maxLength={2000} defaultValue={kid.notes ?? ""} />
            </ActionForm>
            <div className="pt-4">
              <DangerRow label={`Supprimer ${kid.firstName} et tout son historique`}>
                <ActionButton action={deleteChildAction} id={kid.id} label="Supprimer" variant="danger" />
              </DangerRow>
            </div>
          </Disclosure>
        </>
      ) : null}
    </div>
  );
}
