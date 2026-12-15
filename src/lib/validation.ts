import { isValid, parseISO } from "date-fns";
import { z } from "zod";

/** Champ texte facultatif : une chaîne vide devient null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum.`)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional()
    .transform((value) => value ?? null);

/** Date au format AAAA-MM-JJ, réellement existante. */
export const isoDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide.")
  .refine((value) => isValid(parseISO(value)), "Date invalide.");

export const idSchema = z.uuid("Identifiant invalide.");

/** Lit un champ de formulaire texte (absent → chaîne vide). */
export function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Lit une liste de cases cochées (même nom répété). */
export function fieldList(formData: FormData, name: string): string[] {
  return formData.getAll(name).filter((v): v is string => typeof v === "string" && v !== "");
}

/** Nombre facultatif saisi en français (« 1,5 ») ; vide → null. */
export const optionalNumber = (options: { min: number; max: number; integer?: boolean }) =>
  z
    .union([z.number(), z.string()])
    .nullable()
    .optional()
    .transform((value, ctx) => {
      if (value === null || value === undefined) return null;
      const text = String(value).trim().replace(",", ".");
      if (text === "") return null;
      const n = Number(text);
      if (!Number.isFinite(n) || n < options.min || n > options.max || (options.integer && !Number.isInteger(n))) {
        ctx.addIssue({ code: "custom", message: `Nombre attendu entre ${options.min} et ${options.max}.` });
        return z.NEVER;
      }
      return n;
    });
