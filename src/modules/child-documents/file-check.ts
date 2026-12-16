/**
 * Vérifie le VRAI type d'un fichier (d'après son contenu, pas son nom) et retire
 * des photos les informations cachées (lieu GPS, modèle du téléphone, date, commentaires).
 * Sans dépendance : testable directement.
 */
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"] as const;
export type AllowedType = (typeof ALLOWED_TYPES)[number];

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 Mo

export function detectType(bytes: Uint8Array): AllowedType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((b, i) => bytes[i] === b)) return "image/png";
  const pdf = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
  if (bytes.length >= 5 && pdf.every((b, i) => bytes[i] === b)) return "application/pdf";
  return null;
}

/**
 * JPEG : retire les blocs EXIF/XMP (APP1), IPTC (APP13) et commentaires (COM).
 * Garde l'image elle-même, le profil de couleurs (APP2) et les blocs JFIF/Adobe.
 * Renvoie null si le fichier est mal formé.
 */
export function stripJpegMetadata(input: Buffer): Buffer | null {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8) return null;
  const parts: Buffer[] = [input.subarray(0, 2)];
  let i = 2;
  while (i < input.length) {
    if (input[i] !== 0xff) return null;
    // Octets de remplissage 0xFF consécutifs.
    while (input[i + 1] === 0xff) i++;
    const marker = input[i + 1];
    if (marker === undefined) return null;
    // Marqueurs sans longueur.
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(input.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (marker === 0xd9) {
      parts.push(input.subarray(i, i + 2));
      break;
    }
    if (i + 4 > input.length) return null;
    const length = input.readUInt16BE(i + 2);
    if (length < 2 || i + 2 + length > input.length) return null;
    const segment = input.subarray(i, i + 2 + length);
    if (marker === 0xda) {
      // Début de l'image : tout le reste est recopié tel quel.
      parts.push(input.subarray(i));
      break;
    }
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!drop) parts.push(segment);
    i += 2 + length;
  }
  return Buffer.concat(parts);
}

/** PNG : retire les blocs EXIF et texte (eXIf, tEXt, zTXt, iTXt, tIME). */
export function stripPngMetadata(input: Buffer): Buffer | null {
  if (detectType(input) !== "image/png") return null;
  const parts: Buffer[] = [input.subarray(0, 8)];
  const dropped = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);
  let i = 8;
  while (i < input.length) {
    if (i + 12 > input.length) return null;
    const length = input.readUInt32BE(i);
    const type = input.toString("latin1", i + 4, i + 8);
    const end = i + 12 + length;
    if (end > input.length) return null;
    if (!dropped.has(type)) parts.push(input.subarray(i, end));
    i = end;
    if (type === "IEND") break;
  }
  return Buffer.concat(parts);
}

/**
 * Contrôle complet d'un fichier envoyé : type autorisé, taille, nettoyage des photos.
 * Renvoie le fichier à enregistrer, ou un message d'erreur en français.
 */
export function checkDocumentFile(
  input: Buffer,
): { ok: true; bytes: Buffer; mimeType: AllowedType } | { ok: false; message: string } {
  if (input.length === 0) return { ok: false, message: "Le fichier est vide." };
  if (input.length > MAX_DOCUMENT_BYTES) return { ok: false, message: "Fichier trop lourd (10 Mo maximum)." };
  const mimeType = detectType(input);
  if (!mimeType) return { ok: false, message: "Format non accepté : photo (JPEG, PNG) ou PDF uniquement." };
  if (mimeType === "application/pdf") return { ok: true, bytes: input, mimeType };
  const cleaned = mimeType === "image/jpeg" ? stripJpegMetadata(input) : stripPngMetadata(input);
  if (!cleaned) return { ok: false, message: "Ce fichier image semble abîmé." };
  return { ok: true, bytes: cleaned, mimeType };
}
