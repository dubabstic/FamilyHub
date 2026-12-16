"use client";

import { useEffect, useRef } from "react";
import { guessEventType } from "@/modules/calendar/guess-type";

/**
 * Pendant la saisie du titre, choisit la catégorie qui correspond (resto → Sortie des adultes,
 * piscine → Activité des enfants…). Dès que la personne change la catégorie elle-même, on n'y touche plus.
 */
export function TypeGuesser() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const form = anchor.current?.closest("form");
    const title = form?.querySelector<HTMLInputElement>('input[name="title"]');
    const type = form?.querySelector<HTMLSelectElement>('select[name="type"]');
    if (!title || !type) return;
    let chosenByHand = false;
    const onTitle = () => {
      if (chosenByHand) return;
      const guess = guessEventType(title.value);
      if (guess && type.value !== guess) type.value = guess;
    };
    const onType = (event: Event) => {
      if (event.isTrusted) chosenByHand = true;
    };
    title.addEventListener("input", onTitle);
    type.addEventListener("change", onType);
    return () => {
      title.removeEventListener("input", onTitle);
      type.removeEventListener("change", onType);
    };
  }, []);

  return <span ref={anchor} hidden />;
}
