"use client";

import { X } from "@/components/icons";
import { AnimatePresence, motion } from "motion/react";
import { createContext, type ReactNode, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { SHEET } from "./motion-tokens";
import { PressButton } from "./press";

/** Ce qu'un formulaire réussi doit fermer : la fenêtre ou la carte ouverte qui le contient. */
export const CloseContext = createContext<(() => void) | null>(null);

/** Ferme la fenêtre (ou la carte ouverte) qui contient le composant ; null ailleurs. */
export const useCloseSheet = () => useContext(CloseContext);

/**
 * Bouton qui ouvre un formulaire : tiroir qui monte du bas sur téléphone,
 * fenêtre centrée à partir de 640 px. Échap, la croix ou un appui à côté le ferment.
 */
export function SheetButton({
  title,
  trigger,
  label,
  className,
  children,
}: {
  title: string;
  /** Contenu du bouton. */
  trigger: ReactNode;
  /** Nom du bouton s'il n'affiche qu'une icône. */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PressButton type="button" aria-haspopup="dialog" aria-label={label} onClick={() => setOpen(true)} className={className}>
        {trigger}
      </PressButton>
      <AnimatePresence>
        {open ? (
          <Sheet title={title} onClose={() => setOpen(false)}>
            {children}
          </Sheet>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Cette fenêtre n'existe qu'après un appui : window est donc toujours disponible ici.
  const [isWide] = useState(() => window.matchMedia("(min-width: 640px)").matches);
  const hidden = isWide ? { opacity: 0, scale: 0.96 } : { y: "100%" };
  const visible = isWide ? { opacity: 1, scale: 1 } : { y: 0 };

  // <dialog> natif : le reste de la page est inactif et le clavier reste dans la fenêtre.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    const page = document.documentElement;
    const previous = page.style.overflow;
    page.style.overflow = "hidden";
    return () => {
      page.style.overflow = previous;
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Les champs (date, fichier…) envoient aussi « cancel » : seul celui de la fenêtre compte.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget && !event.currentTarget.open) onClose();
      }}
      // overflow-clip et non hidden : sinon le navigateur décale la fenêtre pour montrer le bouton qui reçoit le focus.
      className="fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none items-end justify-center overflow-clip bg-transparent p-0 text-ink backdrop:bg-transparent sm:items-center sm:p-6"
    >
      <motion.div
        aria-hidden
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={SHEET}
        className="absolute inset-0 bg-plum/30 backdrop-blur-xs"
      />
      <motion.div
        initial={hidden}
        animate={visible}
        exit={hidden}
        transition={SHEET}
        className="relative flex max-h-[90dvh] w-full flex-col rounded-t-3xl border border-line bg-surface shadow-card sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line py-2 pr-2 pl-5">
          <h2 id={titleId} className="text-h2 font-semibold text-ink">
            {title}
          </h2>
          <PressButton
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft hover:bg-muted hover:text-ink"
          >
            <X size={20} aria-hidden />
          </PressButton>
        </div>
        <div className="overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <CloseContext value={onClose}>{children}</CloseContext>
        </div>
      </motion.div>
    </dialog>
  );
}
