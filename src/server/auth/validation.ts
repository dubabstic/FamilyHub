import { z } from "zod";

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Le prénom est obligatoire.").max(80, "80 caractères maximum."),
  email: z.string().trim().toLowerCase().pipe(z.email("Adresse email invalide.")),
  password: z
    .string()
    .min(10, "10 caractères minimum.")
    .max(128, "128 caractères maximum."),
});

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Adresse email invalide.")),
  password: z.string().min(1, "Le mot de passe est obligatoire."),
});
