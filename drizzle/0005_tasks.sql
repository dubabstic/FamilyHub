CREATE TYPE "public"."task_priority" AS ENUM('low', 'normal', 'high');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('todo', 'in_progress', 'done');--> statement-breakpoint
CREATE TABLE "task" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" "task_status" DEFAULT 'todo' NOT NULL,
	"priority" "task_priority" DEFAULT 'normal' NOT NULL,
	"due_on" date,
	"assignee_member_id" uuid,
	"created_by_member_id" uuid,
	"completed_at" timestamp with time zone,
	"series_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "task" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "task_series" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"priority" "task_priority" DEFAULT 'normal' NOT NULL,
	"assignee_member_id" uuid,
	"rule" text NOT NULL,
	"next_occurrence_on" date,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_series_household_id_id_key" UNIQUE("household_id","id")
);
--> statement-breakpoint
ALTER TABLE "task_series" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_assignee_fk" FOREIGN KEY ("household_id","assignee_member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE SET NULL ("assignee_member_id") ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_created_by_fk" FOREIGN KEY ("household_id","created_by_member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE SET NULL ("created_by_member_id") ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_series_fk" FOREIGN KEY ("household_id","series_id") REFERENCES "public"."task_series"("household_id","id") ON DELETE SET NULL ("series_id") ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_series" ADD CONSTRAINT "task_series_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_series" ADD CONSTRAINT "task_series_assignee_fk" FOREIGN KEY ("household_id","assignee_member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE SET NULL ("assignee_member_id") ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_household_status_idx" ON "task" USING btree ("household_id","status","due_on");--> statement-breakpoint
CREATE POLICY "task_active" ON "task" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("task"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("task"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "task_series_active" ON "task_series" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("task_series"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("task_series"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);