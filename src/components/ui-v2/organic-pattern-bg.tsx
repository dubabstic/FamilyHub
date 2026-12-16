/**
 * Fond V2 : motif « Prune doux » (feuilles, galets et arcs du logo, 7 % d'opacité dans le fichier),
 * répété derrière tout le contenu. Décoratif : invisible pour les lecteurs d'écran, ne capte aucun appui.
 * Fichier source : public/motif/motif-prune.svg (tuile raccordable de 560 px).
 */
export function OrganicPatternBg() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 hidden bg-[url(/motif/motif-prune.svg)] bg-size-[560px_560px] bg-repeat v2:block"
    />
  );
}
