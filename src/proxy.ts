import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAMES, SESSION_MAX_AGE_SECONDS } from "@/server/auth/session-config";

/**
 * Garde la connexion en vie : à chaque ouverture d'une page, le cookie de session
 * repart pour 30 jours. Sans ça, il expirait 30 jours après la connexion, même en
 * utilisant l'app tous les jours. (La session en base est prolongée en parallèle
 * par Better Auth, au plus une fois par jour.)
 *
 * Ne vérifie rien : la sécurité reste assurée par Better Auth sur chaque page.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  // Seulement les pages consultées (GET) : jamais les formulaires, dont la déconnexion
  // qui efface justement ce cookie.
  if (request.method !== "GET") return response;

  for (const name of SESSION_COOKIE_NAMES) {
    const cookie = request.cookies.get(name);
    if (!cookie?.value) continue;
    response.cookies.set(name, cookie.value, {
      maxAge: SESSION_MAX_AGE_SECONDS,
      httpOnly: true,
      secure: name.startsWith("__Secure-"),
      sameSite: "lax",
      path: "/",
    });
  }
  return response;
}

export const config = {
  // Pas les fichiers techniques ni l'API d'authentification.
  matcher: ["/((?!api/|_next/|icons/|favicon.ico|apple-icon|manifest.webmanifest).*)"],
};
