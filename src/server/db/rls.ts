/**
 * Briques communes pour l'isolation par foyer (Row Level Security).
 *
 * Chaque requête de l'application s'exécute dans une transaction qui définit :
 *   app.household_id : le foyer actif
 *   app.user_id      : l'utilisateur connecté
 * (voir withHousehold / withUser dans ./tenant.ts).
 * Les règles ci-dessous sont appliquées par PostgreSQL lui-même.
 */
import { sql } from "drizzle-orm";
import { type AnyPgColumn, pgPolicy, pgRole, timestamp, uuid } from "drizzle-orm/pg-core";

/** Rôle PostgreSQL utilisé par l'application (créé par scripts/db/init.sql). */
export const appRole = pgRole("familyhub_app").existing();

/** Foyer actif de la transaction, ou NULL s'il n'est pas défini. */
export const currentHouseholdId = sql`nullif(current_setting('app.household_id', true), '')::uuid`;

/** Utilisateur de la transaction, ou NULL s'il n'est pas défini. */
export const currentUserId = sql`nullif(current_setting('app.user_id', true), '')`;

/** Colonnes présentes sur toutes les tables métier. */
export const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const idColumn = () => uuid("id").primaryKey().defaultRandom();

/**
 * Règle RLS standard d'une table métier : lecture et écriture limitées au foyer actif.
 * Usage dans un schéma : (t) => [householdPolicy("ma_table", t.householdId), ...]
 */
export function householdPolicy(table: string, householdId: AnyPgColumn) {
  return pgPolicy(`${table}_active`, {
    for: "all",
    to: appRole,
    using: sql`${householdId} = ${currentHouseholdId}`,
    withCheck: sql`${householdId} = ${currentHouseholdId}`,
  });
}
