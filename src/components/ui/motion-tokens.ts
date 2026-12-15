/** Rythme des animations (voir DESIGN.md) : durées courtes, aucun rebond marqué. */

/** Éléments interactifs : pastille qui glisse, enfoncement, réorganisation d'une liste. */
export const SPRING = { type: "spring", stiffness: 380, damping: 32 } as const;

const EASE = [0.22, 1, 0.36, 1] as const;
/** Case cochée. */
export const TICK = { duration: 0.16, ease: EASE } as const;
/** Apparition d'une carte, filtre. */
export const APPEAR = { duration: 0.22, ease: EASE } as const;
/** Fenêtre ou tiroir. */
export const SHEET = { duration: 0.28, ease: EASE } as const;

export const TAP = { scale: 0.97 } as const;
