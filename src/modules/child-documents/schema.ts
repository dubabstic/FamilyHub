/**
 * Documents privés d'un enfant (carte ISI+, vignettes de mutuelle, carnet de vaccins…).
 *
 * Le fichier n'est JAMAIS stocké en clair : `content` contient le fichier chiffré
 * (AES-256-GCM, voir ./crypto.ts) avec une clé qui vit hors de la base (variable DOCUMENTS_KEY).
 * Aucun fichier n'a d'adresse publique : il ne sort que par l'app, après contrôle
 * de la session, du foyer, du rôle et du mot de passe redemandé.
 */
import { customType, date, foreignKey, index, integer, pgEnum, pgTable, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { child } from "@/modules/children/schema";
import { household, householdMember } from "@/modules/households/schema";
import { householdPolicy, idColumn, timestamps } from "@/server/db/rls";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

export const childDocumentCategory = pgEnum("child_document_category", [
  "identity",
  "health",
  "insurance",
  "school",
  "other",
]);
export type ChildDocumentCategory = (typeof childDocumentCategory.enumValues)[number];

export const childDocument = pgTable(
  "child_document",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    childId: uuid("child_id").notNull(),
    title: text("title").notNull(),
    category: childDocumentCategory("category").notNull(),
    /** Type réel du fichier, vérifié sur son contenu : image/jpeg, image/png ou application/pdf. */
    mimeType: text("mime_type").notNull(),
    /** Taille du fichier en clair, en octets. */
    sizeBytes: integer("size_bytes").notNull(),
    expiresOn: date("expires_on", { mode: "string" }),
    /** Qui l'a ajouté ; devient NULL si le membre quitte le foyer. */
    uploadedByMemberId: uuid("uploaded_by_member_id"),
    /** Version de la clé de chiffrement (permet d'en changer un jour). */
    keyVersion: smallint("key_version").notNull(),
    iv: bytea("iv").notNull(),
    /** Fichier chiffré + code d'authenticité (toute modification est détectée). */
    content: bytea("content").notNull(),
    ...timestamps,
  },
  (t) => [
    foreignKey({
      name: "child_document_child_fk",
      columns: [t.householdId, t.childId],
      foreignColumns: [child.householdId, child.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "child_document_uploader_fk",
      columns: [t.householdId, t.uploadedByMemberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("set null"),
    index("child_document_child_idx").on(t.householdId, t.childId, t.createdAt),
    householdPolicy("child_document", t.householdId),
  ],
);

export const childDocumentAction = pgEnum("child_document_action", ["upload", "view", "download", "delete"]);
export type ChildDocumentAction = (typeof childDocumentAction.enumValues)[number];

/**
 * Journal d'accès : qui a ajouté, ouvert, téléchargé ou supprimé quel document.
 * Le titre est recopié pour rester lisible après la suppression du document.
 */
export const childDocumentAccess = pgTable(
  "child_document_access",
  {
    id: idColumn(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => household.id, { onDelete: "cascade" }),
    childId: uuid("child_id").notNull(),
    documentTitle: text("document_title").notNull(),
    action: childDocumentAction("action").notNull(),
    memberId: uuid("member_id"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: "child_document_access_child_fk",
      columns: [t.householdId, t.childId],
      foreignColumns: [child.householdId, child.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "child_document_access_member_fk",
      columns: [t.householdId, t.memberId],
      foreignColumns: [householdMember.householdId, householdMember.id],
    }).onDelete("set null"),
    index("child_document_access_child_idx").on(t.householdId, t.childId, t.at),
    householdPolicy("child_document_access", t.householdId),
  ],
);
