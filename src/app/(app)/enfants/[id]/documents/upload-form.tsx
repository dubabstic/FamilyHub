"use client";

import { type FormEvent, startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Button, Field, Select } from "@/components/ui/form";
import { addDocumentAction } from "@/modules/child-documents/actions";
import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_LABELS } from "@/modules/child-documents/labels";
import type { ActionResult } from "@/server/action";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 2000;

/**
 * Réduit une photo (2000 px max, JPEG) et, au passage, efface ses infos cachées (GPS, téléphone) :
 * l'image est redessinée, seuls les pixels sont gardés. Renvoie null si le navigateur ne sait pas la lire.
 */
async function shrinkPhoto(file: File): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) return null;
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return null;
  }
}

export function DocumentUploadForm({ childId }: { childId: string }) {
  const [state, formAction, pending] = useActionState<ActionResult<undefined> | null, FormData>(addDocumentAction, null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);
    const data = new FormData(event.currentTarget);
    const file = data.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setLocalError("Choisis une photo ou un PDF.");
      return;
    }
    if (file.type.startsWith("image/")) {
      setPreparing(true);
      const photo = await shrinkPhoto(file);
      setPreparing(false);
      if (!photo) {
        setLocalError("Cette photo n'a pas pu être lue. Essaie une capture ou un autre format (JPEG, PNG).");
        return;
      }
      data.set("file", photo);
    } else if (file.size > MAX_BYTES) {
      setLocalError("Fichier trop lourd (10 Mo maximum).");
      return;
    }
    startTransition(() => formAction(data));
  }

  const error = localError ?? (state && !state.ok ? state.message : null);
  const busy = pending || preparing;

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-3">
      <input type="hidden" name="childId" value={childId} />
      <label className="flex flex-col gap-1.5">
        <span className="text-meta font-medium text-ink-soft v2:font-semibold v2:text-ink">Photo ou PDF (10 Mo max.)</span>
        <input
          type="file"
          name="file"
          required
          accept="image/*,application/pdf"
          className="min-h-11 w-full rounded-xl border border-line bg-muted px-3.5 py-2.5 text-base text-ink file:mr-3 file:rounded-full file:border-0 file:bg-accent-soft file:px-3 file:py-1 file:text-meta file:font-semibold file:text-accent v2:bg-surface"
        />
      </label>
      <Field label="Nom du document" name="title" required maxLength={120} placeholder="Ex. Carte ISI+ recto" />
      <Select
        label="Type"
        name="category"
        defaultValue="identity"
        options={DOCUMENT_CATEGORIES.map((value) => ({ value, label: DOCUMENT_CATEGORY_LABELS[value] }))}
      />
      <Field label="Date d'expiration (facultatif)" name="expiresOn" type="date" />
      {error ? (
        <p role="alert" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-meta font-medium text-danger">
          {error}
        </p>
      ) : null}
      {state?.ok && !busy ? (
        <p role="status" className="text-meta font-medium text-health">
          Document ajouté et chiffré.
        </p>
      ) : null}
      <div>
        <Button type="submit" disabled={busy} className="w-full sm:w-auto">
          {preparing ? "Préparation de la photo…" : pending ? "Envoi chiffré…" : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}
