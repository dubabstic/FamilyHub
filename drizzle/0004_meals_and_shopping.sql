CREATE TYPE "public"."meal_slot" AS ENUM('breakfast', 'lunch', 'snack', 'dinner');--> statement-breakpoint
CREATE TABLE "meal_plan_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"day" date NOT NULL,
	"slot" "meal_slot" NOT NULL,
	"recipe_id" uuid,
	"label" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "meal_plan_entry_household_id_id_key" UNIQUE("household_id","id"),
	CONSTRAINT "meal_plan_entry_has_content" CHECK ("meal_plan_entry"."recipe_id" is not null or "meal_plan_entry"."label" is not null)
);
--> statement-breakpoint
ALTER TABLE "meal_plan_entry" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "meal_plan_entry_child" (
	"household_id" uuid NOT NULL,
	"entry_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	CONSTRAINT "meal_plan_entry_child_entry_id_child_id_pk" PRIMARY KEY("entry_id","child_id")
);
--> statement-breakpoint
ALTER TABLE "meal_plan_entry_child" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "recipe" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"name" text NOT NULL,
	"instructions" text,
	"prep_minutes" integer,
	"servings" integer,
	"is_favorite" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recipe_household_id_id_key" UNIQUE("household_id","id")
);
--> statement-breakpoint
ALTER TABLE "recipe" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "recipe_ingredient" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"recipe_id" uuid NOT NULL,
	"name" text NOT NULL,
	"quantity" numeric(10, 2),
	"unit" text,
	"category" text DEFAULT 'autre' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "shopping_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"list_id" uuid NOT NULL,
	"name" text NOT NULL,
	"quantity" numeric(10, 2),
	"unit" text,
	"category" text DEFAULT 'autre' NOT NULL,
	"from_meal_plan" boolean DEFAULT false NOT NULL,
	"checked_at" timestamp with time zone,
	"checked_by_member_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shopping_item" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "shopping_list" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"name" text NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shopping_list_household_id_id_key" UNIQUE("household_id","id")
);
--> statement-breakpoint
ALTER TABLE "shopping_list" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "meal_plan_entry" ADD CONSTRAINT "meal_plan_entry_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_entry" ADD CONSTRAINT "meal_plan_entry_recipe_fk" FOREIGN KEY ("household_id","recipe_id") REFERENCES "public"."recipe"("household_id","id") ON DELETE SET NULL ("recipe_id") ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_entry_child" ADD CONSTRAINT "meal_plan_entry_child_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_entry_child" ADD CONSTRAINT "meal_plan_entry_child_entry_fk" FOREIGN KEY ("household_id","entry_id") REFERENCES "public"."meal_plan_entry"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "meal_plan_entry_child" ADD CONSTRAINT "meal_plan_entry_child_child_fk" FOREIGN KEY ("household_id","child_id") REFERENCES "public"."child"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_recipe_fk" FOREIGN KEY ("household_id","recipe_id") REFERENCES "public"."recipe"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopping_item" ADD CONSTRAINT "shopping_item_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopping_item" ADD CONSTRAINT "shopping_item_list_fk" FOREIGN KEY ("household_id","list_id") REFERENCES "public"."shopping_list"("household_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopping_item" ADD CONSTRAINT "shopping_item_checked_by_fk" FOREIGN KEY ("household_id","checked_by_member_id") REFERENCES "public"."household_member"("household_id","id") ON DELETE SET NULL ("checked_by_member_id") ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopping_list" ADD CONSTRAINT "shopping_list_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "meal_plan_entry_day_idx" ON "meal_plan_entry" USING btree ("household_id","day");--> statement-breakpoint
CREATE INDEX "recipe_household_idx" ON "recipe" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "recipe_ingredient_recipe_idx" ON "recipe_ingredient" USING btree ("household_id","recipe_id");--> statement-breakpoint
CREATE INDEX "shopping_item_list_idx" ON "shopping_item" USING btree ("household_id","list_id");--> statement-breakpoint
CREATE POLICY "meal_plan_entry_active" ON "meal_plan_entry" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("meal_plan_entry"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("meal_plan_entry"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "meal_plan_entry_child_active" ON "meal_plan_entry_child" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("meal_plan_entry_child"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("meal_plan_entry_child"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "recipe_active" ON "recipe" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("recipe"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("recipe"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "recipe_ingredient_active" ON "recipe_ingredient" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("recipe_ingredient"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("recipe_ingredient"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "shopping_item_active" ON "shopping_item" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("shopping_item"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("shopping_item"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "shopping_list_active" ON "shopping_list" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("shopping_list"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("shopping_list"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);