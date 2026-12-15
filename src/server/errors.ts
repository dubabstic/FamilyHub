/**
 * Erreurs métier typées. Leur message est en français et peut être montré tel quel à l'utilisateur.
 * Toute autre erreur est considérée comme inattendue : elle est journalisée et remplacée
 * par un message générique (voir runAction dans ./action.ts).
 */
export type AppErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "INVITATION_INVALID"
  | "RATE_LIMITED";

export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const unauthenticated = () => new AppError("UNAUTHENTICATED", "Veuillez vous connecter.");
export const forbidden = (message = "Vous n'avez pas les droits pour cette action.") =>
  new AppError("FORBIDDEN", message);
export const notFound = (message = "Élément introuvable.") => new AppError("NOT_FOUND", message);
export const conflict = (message: string) => new AppError("CONFLICT", message);
