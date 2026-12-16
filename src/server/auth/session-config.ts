/**
 * Durée de vie d'une connexion, partagée entre Better Auth et le proxy
 * qui renouvelle le cookie à chaque ouverture de l'app.
 * Fichier sans dépendance serveur : le proxy peut l'importer.
 */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 jours

/** Noms possibles du cookie de session Better Auth (HTTPS en ligne, HTTP en local). */
export const SESSION_COOKIE_NAMES = [
  "__Secure-better-auth.session_token",
  "better-auth.session_token",
] as const;
