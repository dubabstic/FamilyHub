"use client";

import { motion } from "motion/react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { SPRING, TAP } from "./motion-tokens";

const MotionLink = motion.create(Link);

/** Lien (bouton, avatar, carte) qui s'enfonce légèrement sous le doigt. */
export function PressLink(props: ComponentProps<typeof MotionLink>) {
  return <MotionLink whileTap={TAP} transition={SPRING} {...props} />;
}

/** Bouton qui s'enfonce légèrement sous le doigt. */
export function PressButton(props: ComponentProps<typeof motion.button>) {
  return <motion.button whileTap={TAP} transition={SPRING} {...props} />;
}
