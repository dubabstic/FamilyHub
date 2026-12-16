/** Libellés des documents (sans dépendance : utilisables côté navigateur). */
export const DOCUMENT_CATEGORIES = ["identity", "health", "insurance", "school", "other"] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  identity: "Identité",
  health: "Santé",
  insurance: "Mutuelle",
  school: "École / crèche",
  other: "Autre",
};

export const DOCUMENT_ACTION_LABELS = {
  upload: "a ajouté",
  view: "a ouvert",
  download: "a téléchargé",
  delete: "a supprimé",
} as const;

/** Taille lisible : « 320 Ko », « 2,4 Mo ». */
export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}
