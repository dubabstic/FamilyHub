"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { APPEAR, SPRING } from "./motion-tokens";

/**
 * Liste dont les éléments apparaissent en fondu et se réorganisent sans saut.
 * Rien ne bouge au premier affichage de la page.
 */
export function AnimatedList({
  items,
  className,
  itemClassName,
}: {
  items: { key: string; content: ReactNode }[];
  className?: string;
  itemClassName?: string;
}) {
  return (
    <ul className={cn("relative flex flex-col", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item) => (
          <motion.li
            key={item.key}
            layout="position"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ ...APPEAR, layout: SPRING }}
            className={itemClassName}
          >
            {item.content}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
