import { readDocument } from "@/modules/child-documents/service";
import { isDocumentsUnlocked } from "@/modules/child-documents/unlock";
import { getHouseholdContext } from "@/server/context";
import { AppError } from "@/server/errors";

/**
 * Seule porte de sortie d'un document : jamais d'adresse publique.
 * Contrôles : connecté (sinon page de connexion), membre du foyer (RLS), parent, coffre ouvert.
 * Le fichier est déchiffré à la volée et n'est gardé dans aucun cache.
 */
export async function GET(request: Request, { params }: RouteContext<"/enfants/[id]/documents/[docId]/fichier">) {
  const { docId } = await params;
  const ctx = await getHouseholdContext();
  if (!(await isDocumentsUnlocked())) return new Response("Coffre fermé.", { status: 403, headers: noStore });
  const download = new URL(request.url).searchParams.get("telecharger") === "1";
  try {
    const doc = await readDocument(ctx, docId, download ? "download" : "view");
    const extension = doc.mimeType === "application/pdf" ? "pdf" : doc.mimeType === "image/png" ? "png" : "jpg";
    const filename = `${doc.title}.${extension}`;
    const asciiName = filename.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "") || `document.${extension}`;
    return new Response(new Uint8Array(doc.bytes), {
      headers: {
        ...noStore,
        "Content-Type": doc.mimeType,
        "Content-Length": String(doc.bytes.length),
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        // Peut s'afficher dans la page de l'app, jamais dans un autre site.
        "X-Frame-Options": "SAMEORIGIN",
        "Content-Security-Policy":
          doc.mimeType === "application/pdf"
            ? "frame-ancestors 'self'"
            : "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'; sandbox",
      },
    });
  } catch (error) {
    if (error instanceof AppError && (error.code === "NOT_FOUND" || error.code === "FORBIDDEN")) {
      return new Response(error.message, { status: error.code === "NOT_FOUND" ? 404 : 403, headers: noStore });
    }
    throw error;
  }
}

const noStore = {
  "Cache-Control": "private, no-store, max-age=0",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
};
