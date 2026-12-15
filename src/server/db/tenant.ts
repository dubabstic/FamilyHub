import "server-only";
import { sql } from "drizzle-orm";
import { db, type Database } from "./client";

/** Transaction Drizzle, déjà marquée avec le foyer et l'utilisateur. */
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type HouseholdScope = {
  householdId: string;
  userId: string;
};

/**
 * Exécute `fn` dans une transaction limitée à UN foyer.
 * PostgreSQL (RLS) refusera toute ligne d'un autre foyer, même si une requête oublie son filtre.
 * C'est le seul moyen prévu pour lire ou écrire des données métier.
 */
export async function withHousehold<T>(scope: HouseholdScope, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db().transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('app.household_id', ${scope.householdId}, true), set_config('app.user_id', ${scope.userId}, true)`,
    );
    return fn(tx);
  });
}

/**
 * Transaction sans foyer actif : seules les adhésions de l'utilisateur (et les foyers correspondants)
 * sont visibles. Sert à retrouver « mes foyers » avant d'en choisir un.
 */
export async function withUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db().transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    return fn(tx);
  });
}
