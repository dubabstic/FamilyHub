/**
 * Extrait le jeton d'un lien d'invitation collé tel quel (lien complet ou jeton seul).
 * Renvoie null si le texte ne contient pas de jeton au bon format (43 caractères base64url).
 */
export function extractInvitationToken(input: string): string | null {
  const match = input.trim().match(/(?:^|\/invitation\/)([A-Za-z0-9_-]{43})(?:[/?#].*)?$/);
  return match?.[1] ?? null;
}
