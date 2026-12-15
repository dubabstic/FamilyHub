import { z } from "zod";

/** Vrai si le fuseau est reconnu par le moteur (« Europe/Paris », « UTC »…). */
function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("fr", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const householdNameSchema = z
  .string()
  .trim()
  .min(1, "Le nom du foyer est obligatoire.")
  .max(80, "80 caractères maximum.");

export const createHouseholdSchema = z.object({
  name: householdNameSchema,
  timezone: z
    .string()
    .refine(isValidTimezone, "Fuseau horaire inconnu.")
    .default("Europe/Paris"),
});
export type CreateHouseholdInput = z.input<typeof createHouseholdSchema>;

export const renameHouseholdSchema = z.object({ name: householdNameSchema });

export const createInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Adresse email invalide.")),
});
export type CreateInvitationInput = z.input<typeof createInvitationSchema>;

export const invitationTokenSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{43}$/, "Lien d'invitation invalide.");

export const idSchema = z.uuid("Identifiant invalide.");
