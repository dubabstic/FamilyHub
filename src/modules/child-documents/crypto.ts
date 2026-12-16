import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "@/server/env";

/**
 * Chiffrement des documents : AES-256-GCM.
 * - Une clé de 32 octets (DOCUMENTS_KEY) qui vit dans les réglages secrets de l'hébergeur, pas dans la base.
 * - Un vecteur aléatoire (iv) différent pour chaque fichier.
 * - Le foyer et l'identifiant du document sont « collés » au chiffré (données associées) :
 *   un fichier recopié vers une autre ligne ou un autre foyer devient illisible.
 * - Le code d'authenticité (16 octets, à la fin du chiffré) détecte toute modification.
 */
export const CURRENT_KEY_VERSION = 1;
const TAG_LENGTH = 16;

export function documentsEnabled(): boolean {
  return Boolean(env().DOCUMENTS_KEY);
}

function keyFor(version: number): Buffer {
  const raw = env().DOCUMENTS_KEY;
  if (!raw || version !== CURRENT_KEY_VERSION) {
    throw new Error("Clé de chiffrement des documents absente ou inconnue (DOCUMENTS_KEY).");
  }
  return Buffer.from(raw, "base64");
}

function associatedData(householdId: string, documentId: string): Buffer {
  return Buffer.from(`familyhub/child-document/v1/${householdId}/${documentId}`, "utf8");
}

export function encryptDocument(plain: Buffer, householdId: string, documentId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(CURRENT_KEY_VERSION), iv, { authTagLength: TAG_LENGTH });
  cipher.setAAD(associatedData(householdId, documentId));
  const content = Buffer.concat([cipher.update(plain), cipher.final(), cipher.getAuthTag()]);
  return { iv, content, keyVersion: CURRENT_KEY_VERSION };
}

export function decryptDocument(
  stored: { iv: Buffer; content: Buffer; keyVersion: number },
  householdId: string,
  documentId: string,
): Buffer {
  const tag = stored.content.subarray(stored.content.length - TAG_LENGTH);
  const body = stored.content.subarray(0, stored.content.length - TAG_LENGTH);
  const decipher = createDecipheriv("aes-256-gcm", keyFor(stored.keyVersion), stored.iv, {
    authTagLength: TAG_LENGTH,
  });
  decipher.setAAD(associatedData(householdId, documentId));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]);
}
