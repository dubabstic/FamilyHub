CREATE TYPE "public"."food_group" AS ENUM('vegetable', 'starch', 'protein', 'fruit');--> statement-breakpoint
CREATE TABLE "food" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"name" text NOT NULL,
	"food_group" "food_group" NOT NULL,
	"category" text DEFAULT 'autre' NOT NULL,
	"is_hidden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "food_household_id_id_key" UNIQUE("household_id","id")
);
--> statement-breakpoint
ALTER TABLE "food" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "meal_plan_entry_food" (
	"household_id" uuid NOT NULL,
	"entry_id" uuid NOT NULL,
	"food_id" uuid NOT NULL,
	CONSTRAINT "meal_plan_entry_food_entry_id_food_id_pk" PRIMARY KEY("entry_id","food_id")
);
--> statement-breakpoint
ALTER TABLE "meal_plan_entry_food" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "food" ADD CONSTRAINT "food_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_entry_food" ADD CONSTRAINT "meal_plan_entry_food_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_entry_food" ADD CONSTRAINT "meal_plan_entry_food_entry_fk" FOREIGN KEY ("household_id","entry_id") REFERENCES "public"."meal_plan_entry"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_entry_food" ADD CONSTRAINT "meal_plan_entry_food_food_fk" FOREIGN KEY ("household_id","food_id") REFERENCES "public"."food"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "food_household_name_key" ON "food" USING btree ("household_id",lower("name"));--> statement-breakpoint
CREATE POLICY "food_active" ON "food" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("food"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("food"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "meal_plan_entry_food_active" ON "meal_plan_entry_food" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("meal_plan_entry_food"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("meal_plan_entry_food"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);