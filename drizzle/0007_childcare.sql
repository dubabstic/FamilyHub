CREATE TYPE "public"."childcare_run_kind" AS ENUM('drop_off', 'pick_up');--> statement-breakpoint
CREATE TABLE "childcare_run" (
	"household_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"day" date NOT NULL,
	"kind" "childcare_run_kind" NOT NULL,
	"member_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "childcare_run_child_id_day_kind_pk" PRIMARY KEY("child_id","day","kind")
);
--> statement-breakpoint
ALTER TABLE "childcare_run" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "childcare_run" ADD CONSTRAINT "childcare_run_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "childcare_run" ADD CONSTRAINT "childcare_run_child_fk" FOREIGN KEY ("household_id","child_id") REFERENCES "public"."child"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "childcare_run" ADD CONSTRAINT "childcare_run_member_fk" FOREIGN KEY ("household_id","member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "childcare_run_day_idx" ON "childcare_run" USING btree ("household_id","day");--> statement-breakpoint
CREATE POLICY "childcare_run_active" ON "childcare_run" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("childcare_run"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("childcare_run"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);