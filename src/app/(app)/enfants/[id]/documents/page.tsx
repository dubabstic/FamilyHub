import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { ChevronRight, FileText, ImageIcon, Lock, Plus, ShieldCheck } from "@/components/icons";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Card, Disclosure, Empty, Field, PageTitle, RowList } from "@/components/ui/form";
import { formatDay, todayIn } from "@/lib/dates";
import { lockDocumentsAction, signOutOtherDevicesAction, unlockDocumentsAction } from "@/modules/child-documents/actions";
import { documentsEnabled } from "@/modules/child-documents/crypto";
import { DOCUMENT_ACTION_LABELS, DOCUMENT_CATEGORY_LABELS, formatSize } from "@/modules/child-documents/labels";
import { listAccessLog, listDocuments } from "@/modules/child-documents/service";
import { isDocumentsUnlocked, UNLOCK_MINUTES } from "@/modules/child-documents/unlock";
import { getChild } from "@/modules/children/service";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";
import { DocumentUploadForm } from "./upload-form";

export default async function ChildDocumentsPage({ params }: PageProps<"/enfants/[id]/documents">) {
  const { id } = await params;
  const ctx = await getHouseholdContext();
  const kid = await getChild(ctx, id).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  const back = { href: `/enfants/${kid.id}`, label: kid.firstName };
  const title = (
    <PageTitle back={back} icon={<Lock size={22} aria-hidden />} eyebrow={`Fiche de ${kid.firstName}`}>
      Documents
    </PageTitle>
  );

  if (!can(ctx.role, "documents.read")) {
    return (
      <div className="flex w-full max-w-2xl flex-col gap-5">
        {title}
        <Card>
          <Empty>Les documents de {kid.firstName} sont réservés aux parents.</Empty>
        </Card>
      </div>
    );
  }

  if (!documentsEnabled()) {
    return (
      <div className="flex w-full max-w-2xl flex-col gap-5">
        {title}
        <Card>
          <Empty>
            Les documents ne sont pas encore activés sur ce serveur : il manque la clé de chiffrement
            (réglage DOCUMENTS_KEY).
          </Empty>
        </Card>
      </div>
    );
  }

  if (!(await isDocumentsUnlocked())) {
    return (
      <div className="flex w-full max-w-2xl flex-col gap-5">
        {title}
        <Card>
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
              <Lock size={20} aria-hidden />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-h3 font-semibold text-ink">Espace protégé</h2>
              <p className="text-sm text-ink-soft">
                Carte ISI+, mutuelle, vaccins… Pour ta sécurité, retape ton mot de passe. L&apos;espace se
                referme tout seul après {UNLOCK_MINUTES} minutes.
              </p>
            </div>
          </div>
          <ActionForm action={unlockDocumentsAction} submitLabel="Ouvrir" pendingLabel="Vérification…">
            <input type="hidden" name="childId" value={kid.id} />
            <input type="text" name="username" autoComplete="username" defaultValue={ctx.user.email} hidden readOnly />
            <Field label="Mot de passe" name="password" type="password" required autoComplete="current-password" />
          </ActionForm>
        </Card>
      </div>
    );
  }

  const [documents, log] = await Promise.all([listDocuments(ctx, kid.id), listAccessLog(ctx, kid.id)]);
  const today = todayIn(ctx.timezone);
  const canWrite = can(ctx.role, "documents.write");

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      {title}

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-health-soft px-4 py-3 text-meta text-ink v2:rounded-3xl">
        <span className="flex items-center gap-2">
          <ShieldCheck size={18} aria-hidden className="shrink-0 text-health" />
          Fichiers chiffrés, visibles seulement par les parents.
        </span>
        <ActionButton action={lockDocumentsAction} id={kid.id} label="Fermer" icon={<Lock size={14} aria-hidden />} />
      </div>

      <Card className="py-1">
        {documents.length === 0 ? (
          <Empty>Aucun document pour {kid.firstName}.</Empty>
        ) : (
          <RowList>
            {documents.map((doc) => {
              const expired = doc.expiresOn !== null && doc.expiresOn < today;
              return (
                <li key={doc.id}>
                  <Link
                    href={`/enfants/${kid.id}/documents/${doc.id}`}
                    prefetch={false}
                    className="flex items-center gap-3 py-3"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-ink-soft">
                      {doc.mimeType === "application/pdf" ? <FileText size={20} aria-hidden /> : <ImageIcon size={20} aria-hidden />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-h3 font-semibold text-ink">{doc.title}</span>
                      <span className="text-meta text-ink-soft">
                        {DOCUMENT_CATEGORY_LABELS[doc.category]} · {formatSize(doc.sizeBytes)}
                        {doc.expiresOn ? (
                          <span className={expired ? "font-semibold text-danger" : undefined}>
                            {" "}
                            · {expired ? "expiré le" : "expire le"} {formatDay(doc.expiresOn)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-faint" />
                  </Link>
                </li>
              );
            })}
          </RowList>
        )}
      </Card>

      {canWrite ? (
        <Disclosure
          summary={
            <>
              <Plus size={18} aria-hidden /> Ajouter un document
            </>
          }
        >
          <DocumentUploadForm childId={kid.id} />
        </Disclosure>
      ) : null}

      <Card title="Qui a fait quoi">
        {log.length === 0 ? (
          <Empty>Rien pour l&apos;instant.</Empty>
        ) : (
          <ul className="flex flex-col gap-2 text-meta text-ink-soft">
            {log.map((entry) => (
              <li key={entry.id}>
                <span className="font-semibold text-ink">{entry.memberName ?? "Un ancien membre"}</span>{" "}
                {DOCUMENT_ACTION_LABELS[entry.action]} « {entry.documentTitle} » ·{" "}
                {format(new TZDate(entry.at, ctx.timezone), "d MMM 'à' HH'h'mm", { locale: fr })}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Téléphone perdu ?">
        <p className="text-sm text-ink-soft">
          Déconnecte tous tes autres appareils (téléphone, tablette, ordinateur). Seul celui-ci reste
          connecté. Pense aussi à changer ton mot de passe.
        </p>
        <div>
          <ActionButton
            action={signOutOtherDevicesAction}
            id={kid.id}
            label="Déconnecter mes autres appareils"
            pendingLabel="Déconnexion…"
            variant="outline"
          />
        </div>
      </Card>
    </div>
  );
}
