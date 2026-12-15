CREATE TYPE "public"."event_type" AS ENUM('family', 'personal', 'medical', 'activity');--> statement-breakpoint
CREATE TABLE "event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"title" text NOT NULL,
	"type" "event_type" NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"all_day" boolean DEFAULT false NOT NULL,
	"location" text,
	"notes" text,
	"created_by_member_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_household_id_id_key" UNIQUE("household_id","id"),
	CONSTRAINT "event_ends_after_start" CHECK ("event"."ends_at" is null or "event"."ends_at" >= "event"."starts_at")
);
--> statement-breakpoint
ALTER TABLE "event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "event_assignee" (
	"household_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	CONSTRAINT "event_assignee_event_id_member_id_pk" PRIMARY KEY("event_id","member_id")
);
--> statement-breakpoint
ALTER TABLE "event_assignee" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "event_child" (
	"household_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	CONSTRAINT "event_child_event_id_child_id_pk" PRIMARY KEY("event_id","child_id")
);
--> statement-breakpoint
ALTER TABLE "event_child" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_created_by_fk" FOREIGN KEY ("household_id","created_by_member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE SET NULL ("created_by_member_id") ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_assignee" ADD CONSTRAINT "event_assignee_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_assignee" ADD CONSTRAINT "event_assignee_event_fk" FOREIGN KEY ("household_id","event_id") REFERENCES "public"."event"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_assignee" ADD CONSTRAINT "event_assignee_member_fk" FOREIGN KEY ("household_id","member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_child" ADD CONSTRAINT "event_child_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_child" ADD CONSTRAINT "event_child_event_fk" FOREIGN KEY ("household_id","event_id") REFERENCES "public"."event"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_child" ADD CONSTRAINT "event_child_child_fk" FOREIGN KEY ("household_id","child_id") REFERENCES "public"."child"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_household_starts_idx" ON "event" USING btree ("household_id","starts_at");--> statement-breakpoint
CREATE POLICY "event_active" ON "event" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("event"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("event"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "event_assignee_active" ON "event_assignee" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("event_assignee"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("event_assignee"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "event_child_active" ON "event_child" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("event_child"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("event_child"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);