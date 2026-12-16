import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { env } from "@/server/env";

/** Vrai si cet e-mail figure dans ADMIN_EMAILS (variable Vercel). Vide = personne. */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowed = (env().ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

export type AdminRow = {
  userName: string;
  email: string;
  signedUpAt: Date;
  lastSeenAt: Date | null;
  householdName: string | null;
  role: string | null;
  memberCount: number | null;
};

/**
 * Inscrits et leur foyer, en lecture seule (fonction SQL admin_overview, migration 0015).
 * N'appeler qu'après isAdminEmail : la fonction lit par-dessus les règles des foyers.
 */
export async function listSignups(): Promise<AdminRow[]> {
  const result = await db().execute<{
    user_name: string;
    email: string;
    signed_up_at: string | Date;
    last_seen_at: string | Date | null;
    household_name: string | null;
    role: string | null;
    member_count: number | null;
  }>(sql`select * from admin_overview()`);
  // node-postgres peut renvoyer les dates en texte via execute : on normalise.
  return result.rows.map((row) => ({
    userName: row.user_name,
    email: row.email,
    signedUpAt: new Date(row.signed_up_at),
    lastSeenAt: row.last_seen_at ? new Date(row.last_seen_at) : null,
    householdName: row.household_name,
    role: row.role,
    memberCount: row.member_count,
  }));
}
