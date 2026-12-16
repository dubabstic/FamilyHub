import type { HomeColor } from "@/lib/home-color";
import type { HouseholdRole } from "@/modules/households/schema";

/** Utilisateur connecté, réduit au strict nécessaire. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

/**
 * Contexte de toute requête sur des données familiales : qui agit, dans quel foyer, avec quel rôle.
 * Les services métier exigent ce contexte : sans lui, aucune donnée n'est accessible.
 */
export type HouseholdContext = {
  userId: string;
  householdId: string;
  householdName: string;
  timezone: string;
  /** V2 : couleur du bandeau de l'accueil (lib/home-color.ts). */
  homeColor: HomeColor;
  memberId: string;
  role: HouseholdRole;
  user: SessionUser;
};
