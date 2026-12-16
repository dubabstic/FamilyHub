CREATE TYPE "public"."child_document_action" AS ENUM('upload', 'view', 'download', 'delete');--> statement-breakpoint
CREATE TYPE "public"."child_document_category" AS ENUM('identity', 'health', 'insurance', 'school', 'other');--> statement-breakpoint
CREATE TABLE "child_document" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"title" text NOT NULL,
	"category" "child_document_category" NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"expires_on" date,
	"uploaded_by_member_id" uuid,
	"key_version" smallint NOT NULL,
	"iv" "bytea" NOT NULL,
	"content" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "child_document" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "child_document_access" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"document_title" text NOT NULL,
	"action" "child_document_action" NOT NULL,
	"member_id" uuid,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "child_document_access" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "child_document" ADD CONSTRAINT "child_document_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_document" ADD CONSTRAINT "child_document_child_fk" FOREIGN KEY ("household_id","child_id") REFERENCES "public"."child"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_document" ADD CONSTRAINT "child_document_uploader_fk" FOREIGN KEY ("household_id","uploaded_by_member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE SET NULL ("uploaded_by_member_id") ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_document_access" ADD CONSTRAINT "child_document_access_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_document_access" ADD CONSTRAINT "child_document_access_child_fk" FOREIGN KEY ("household_id","child_id") REFERENCES "public"."child"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_document_access" ADD CONSTRAINT "child_document_access_member_fk" FOREIGN KEY ("household_id","member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE SET NULL ("member_id") ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "child_document_child_idx" ON "child_document" USING btree ("household_id","child_id","created_at");--> statement-breakpoint
CREATE INDEX "child_document_access_child_idx" ON "child_document_access" USING btree ("household_id","child_id","at");--> statement-breakpoint
CREATE POLICY "child_document_active" ON "child_document" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("child_document"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("child_document"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "child_document_access_active" ON "child_document_access" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("child_document_access"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("child_document_access"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
-- Le fichier est déjà chiffré : inutile que PostgreSQL essaie de le compresser.
ALTER TABLE "child_document" ALTER COLUMN "iv" SET STORAGE EXTERNAL;--> statement-breakpoint
ALTER TABLE "child_document" ALTER COLUMN "content" SET STORAGE EXTERNAL;--> statement-breakpoint
-- Le journal d'accès ne peut qu'être complété : l'application ne peut ni le modifier ni l'effacer.
-- (La suppression d'un enfant l'efface quand même, via la clé étrangère.)
REVOKE UPDATE, DELETE ON "child_document_access" FROM familyhub_app;
