/**
 * Foyers, membres et invitations.
 * Toutes les tables portent household_id et sont protégées par RLS.
 */
import { sql } from "drizzle-orm";
import {
  foreignKey,
  index,
  pgEnum,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/server/auth/schema";
import { appRole, currentHouseholdId, currentUserId, idColumn, timestamps } from "@/server/db/rls";

/** Rôles possibles dans un foyer. `caregiver` est réservé pour plus tard (nounou, grands-parents). */
export const householdRole = pgEnum("household_role", ["owner", "parent", "caregiver"]);
export type HouseholdRole = (typeof householdRole.enumValues)[number];

export const household = pgTable(
  "household",
  {
    id: idColumn(),
    name: text("name").notNull(),
    timezone: text("timezone").notNull().default("Europe/Paris"),
    /** V2 : couleur du bandeau de l'accueil, commune au foyer (valeurs dans lib/home-color.ts). */
    homeColor: text("home_color").notNull().default("prune"),
    ...timestamps,
  },
  (t) => [
    // Lecture/écriture du foyer actif de la transaction.
    pgPolicy("household_active", {
      for: "all",
      to: appRole,
      using: sql`${t.id} = ${currentHouseholdId}`,
      withCheck: sql`${t.id} = ${currentHouseholdId}`,
    }),
    // Lecture seule des foyers dont l'utilisateur est membre (pour choisir son foyer).
    pgPolicy("household_read_as_member", {
      for: "select",
      to: appRole,
      using: sql`exists (select 1 from household_member m where m.household_id = ${t.id} and m.user_id = ${currentUserId})`,
    }),
  ],
);

export const householdMember = pgTable(
  "household_member",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: householdRole("role").notNull(),
    displayName: text("display_name").notNull(),
    ...timestamps,
  },
  (t) => [
    // Permet aux autres tables de pointer vers (household_id, id) : lien « même foyer » garanti.
    unique("household_member_household_id_id_key").on(t.householdId, t.id),
    unique("household_member_household_id_user_id_key").on(t.householdId, t.userId),
    index("household_member_user_id_idx").on(t.userId),
    pgPolicy("household_member_active", {
      for: "all",
      to: appRole,
      using: sql`${t.householdId} = ${currentHouseholdId}`,
      withCheck: sql`${t.householdId} = ${currentHouseholdId}`,
    }),
    // Un utilisateur voit ses propres adhésions, quel que soit le foyer actif.
    pgPolicy("household_member_read_own", {
      for: "select",
      to: appRole,
      using: sql`${t.userId} = ${currentUserId}`,
    }),
  ],
);

export const householdInvitation = pgTable(
  "household_invitation",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: householdRole("role").notNull(),
    /** Empreinte SHA-256 du jeton : le jeton lui-même n'est jamais stocké. */
    tokenHash: text("token_hash").notNull().unique(),
    invitedByMemberId: uuid("invited_by_member_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    acceptedByUserId: text("accepted_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: "household_invitation_invited_by_fk",
      columns: [t.householdId, t.invitedByMemberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("cascade"),
    index("household_invitation_household_id_idx").on(t.householdId),
    pgPolicy("household_invitation_active", {
      for: "all",
      to: appRole,
      using: sql`${t.householdId} = ${currentHouseholdId}`,
      withCheck: sql`${t.householdId} = ${currentHouseholdId}`,
    }),
  ],
);
