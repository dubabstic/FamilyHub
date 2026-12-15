"use client";

import { type FormEvent, startTransition } from "react";

/**
 * Par défaut, React vide tous les champs d'un <form action={…}> après l'envoi, même en cas
 * d'erreur : l'utilisateur perdrait ce qu'il a tapé. Ce gestionnaire envoie le formulaire
 * lui-même et garde donc les valeurs. (Sans JavaScript, l'attribut action reste utilisé.)
 */
export function submitKeepingValues(formAction: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => formAction(data));
  };
}
