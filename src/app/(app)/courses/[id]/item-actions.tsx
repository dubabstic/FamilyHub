"use client";

import { Pencil, Trash2, X } from "@/components/icons";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { type ReactNode, useActionState, useRef } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { ActionButton } from "@/components/ui/action-button";
import { Field, FormMessage, Select } from "@/components/ui/form";
import { SheetButton } from "@/components/ui/sheet";
import { deleteItemAction, updateItemAction } from "@/modules/shopping/actions";
import { SHOPPING_CATEGORIES } from "@/modules/shopping/categories";

/** Distance (px) à glisser vers la gauche pour supprimer un article. */
const SWIPE_DELETE = 96;

/**
 * Ligne d'article : glisser vers la gauche la supprime ; le crayon ouvre la modification
 * (texte et rayon) ; la croix supprime aussi, pour ceux qui ne glissent pas.
 */
export function ItemRow({
  id,
  text,
  name,
  category,
  children,
}: {
  id: string;
  /** Texte modifiable, ex. « 2 oignons ». */
  text: string;
  name: string;
  category: string;
  /** La case à cocher et le nom. */
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(deleteItemAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const x = useMotionValue(0);
  const hintOpacity = useTransform(x, [-SWIPE_DELETE, -24, 0], [1, 0.4, 0]);

  return (
    <div className="relative">
      <motion.div
        aria-hidden
        style={{ opacity: hintOpacity }}
        className="absolute inset-0 flex items-center justify-end gap-1.5 bg-danger px-4 text-meta font-semibold text-on-accent"
      >
        <Trash2 size={16} /> Supprimer
      </motion.div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.6, right: 0 }}
        style={{ x, touchAction: "pan-y" }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -SWIPE_DELETE && !pending) {
            animate(x, -400, { duration: 0.15 });
            formRef.current?.requestSubmit();
          } else {
            animate(x, 0);
          }
        }}
        className="relative flex items-center gap-0.5 bg-surface pl-3 pr-1"
      >
        <div className="flex min-w-0 flex-1">{children}</div>
        <SheetButton
          title="Modifier l'article"
          label={`Modifier ${name}`}
          trigger={<Pencil size={15} aria-hidden />}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-faint hover:bg-muted hover:text-ink"
        >
          <ActionForm action={updateItemAction} submitLabel="Enregistrer" labels={{ text: "Article", category: "Rayon" }}>
            <input type="hidden" name="id" value={id} />
            <Field label="Article" name="text" required maxLength={90} defaultValue={text} autoComplete="off" />
            <Select label="Rayon" name="category" defaultValue={category} options={SHOPPING_CATEGORIES} />
            <p className="text-meta text-ink-soft">
              Si vous changez le rayon, l&apos;app s&apos;en souviendra pour la prochaine fois.
            </p>
          </ActionForm>
          <div className="mt-4 flex justify-center border-t border-line pt-3">
            <ActionButton action={deleteItemAction} id={id} label="Supprimer l'article" variant="danger" />
          </div>
        </SheetButton>
        <form ref={formRef} action={formAction}>
          <input type="hidden" name="id" value={id} />
          <button
            type="submit"
            disabled={pending}
            aria-label={`Supprimer ${name}`}
            title={`Supprimer ${name}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-faint hover:bg-muted hover:text-ink disabled:opacity-50"
          >
            <X size={16} aria-hidden />
          </button>
        </form>
      </motion.div>
      <FormMessage state={state} />
    </div>
  );
}
