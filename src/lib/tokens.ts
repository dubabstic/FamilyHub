import { createHash, randomBytes } from "node:crypto";

/** Jeton aléatoire de 32 octets (256 bits), encodé en base64url : 43 caractères. */
export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Empreinte SHA-256 : c'est elle, et jamais le jeton, qui est stockée en base. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
