CREATE TYPE "public"."child_entry_kind" AS ENUM('key_info', 'note', 'observation');--> statement-breakpoint
CREATE TABLE "child_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"kind" "child_entry_kind" NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"occurred_on" date NOT NULL,
	"author_member_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "child_entry" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "child_entry" ADD CONSTRAINT "child_entry_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_entry" ADD CONSTRAINT "child_entry_child_fk" FOREIGN KEY ("household_id","child_id") REFERENCES "public"."child"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_entry" ADD CONSTRAINT "child_entry_author_fk" FOREIGN KEY ("household_id","author_member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE SET NULL ("author_member_id") ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "child_entry_child_idx" ON "child_entry" USING btree ("household_id","child_id","occurred_on");--> statement-breakpoint
CREATE POLICY "child_entry_active" ON "child_entry" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("child_entry"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("child_entry"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);