import { Download, Trash2 } from "@/components/icons";
import { notFound, redirect } from "next/navigation";
import { ActionButton } from "@/components/ui/action-button";
import { buttonStyles, Card, DangerRow, PageTitle } from "@/components/ui/form";
import { formatDay } from "@/lib/dates";
import { deleteDocumentAction } from "@/modules/child-documents/actions";
import { DOCUMENT_CATEGORY_LABELS, formatSize } from "@/modules/child-documents/labels";
import { getDocumentMeta } from "@/modules/child-documents/service";
import { isDocumentsUnlocked } from "@/modules/child-documents/unlock";
import { getChild } from "@/modules/children/service";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";
import { can } from "@/server/permissions";

export default async function ChildDocumentPage({ params }: PageProps<"/enfants/[id]/documents/[docId]">) {
  const { id, docId } = await params;
  const ctx = await getHouseholdContext();
  const listHref = `/enfants/${id}/documents`;
  if (!can(ctx.role, "documents.read") || !(await isDocumentsUnlocked())) redirect(listHref);
  const [kid, doc] = await Promise.all([getChild(ctx, id), getDocumentMeta(ctx, docId)]).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  if (doc.childId !== kid.id) notFound();

  const fileHref = `${listHref}/${doc.id}/fichier`;
  const isPdf = doc.mimeType === "application/pdf";

  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <PageTitle back={{ href: listHref, label: `Documents de ${kid.firstName}` }}>{doc.title}</PageTitle>
      <p className="-mt-3 text-meta text-ink-soft">
        {DOCUMENT_CATEGORY_LABELS[doc.category]} · {formatSize(doc.sizeBytes)}
        {doc.expiresOn ? ` · expire le ${formatDay(doc.expiresOn)}` : ""}
      </p>

      <Card className="items-center p-2 v2:p-2">
        {isPdf ? (
          <iframe src={fileHref} title={doc.title} className="h-[70vh] w-full rounded-xl bg-muted" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- fichier privé, servi sans cache ni optimisation
          <img src={fileHref} alt={doc.title} className="max-h-[75vh] w-auto max-w-full rounded-xl" />
        )}
      </Card>

      <div className="flex flex-wrap gap-2">
        {isPdf ? (
          <a href={fileHref} className={buttonStyles.outline}>
            Ouvrir en plein écran
          </a>
        ) : null}
        <a href={`${fileHref}?telecharger=1`} download className={buttonStyles.outline}>
          <Download size={16} aria-hidden /> Télécharger
        </a>
      </div>
      <p className="text-meta text-ink-faint">
        Un fichier téléchargé n&apos;est plus protégé par FamilyHub : pense à l&apos;effacer de ton téléphone ensuite.
      </p>

      {can(ctx.role, "documents.write") ? (
        <DangerRow label="Supprimer définitivement ce document">
          <ActionButton
            action={deleteDocumentAction}
            id={doc.id}
            label="Supprimer"
            variant="danger"
            icon={<Trash2 size={14} aria-hidden />}
          />
        </DangerRow>
      ) : null}
    </div>
  );
}
