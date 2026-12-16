import type { ReactNode } from "react";

/**
 * Affiche son contenu seulement dans une version de l'interface.
 * Les deux versions sont rendues par le serveur et c'est le CSS qui choisit
 * (selon <html data-ui-version>) : bascule instantanée, aucun décalage au chargement.
 * `display: contents` : l'enveloppe ne change pas la mise en page.
 */
export function V1Only({ children }: { children: ReactNode }) {
  return <div className="contents v2:hidden">{children}</div>;
}

export function V2Only({ children }: { children: ReactNode }) {
  return <div className="hidden v2:contents">{children}</div>;
}
