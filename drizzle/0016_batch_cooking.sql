-- Batch cooking bébé : infos de portion sur les recettes, lots préparés (frigo / congélateur) et leurs enfants.
-- Uniquement des ajouts. Idempotente : peut être rejouée sans erreur si une partie existe déjà
-- (ex. base touchée par une prévisualisation), rien n'est recréé ni modifié.
DO $$ BEGIN
  CREATE TYPE "public"."meal_moment" AS ENUM('meal', 'snack');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."batch_storage" AS ENUM('fridge', 'freezer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN IF NOT EXISTS "for_baby" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN IF NOT EXISTS "moment" "meal_moment" DEFAULT 'meal' NOT NULL;--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN IF NOT EXISTS "portion_size" numeric(8, 2);--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN IF NOT EXISTS "portion_unit" text;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "batch_lot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"recipe_id" uuid,
	"label" text NOT NULL,
	"moment" "meal_moment" DEFAULT 'meal' NOT NULL,
	"storage" "batch_storage" DEFAULT 'fridge' NOT NULL,
	"prepared_on" date NOT NULL,
	"portions_made" integer NOT NULL,
	"portions_left" integer NOT NULL,
	"portion_size" numeric(8, 2),
	"portion_unit" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batch_lot_household_id_id_key" UNIQUE("household_id","id"),
	CONSTRAINT "batch_lot_portions" CHECK ("batch_lot"."portions_made" between 1 and 100 and "batch_lot"."portions_left" between 0 and "batch_lot"."portions_made"),
	CONSTRAINT "batch_lot_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action,
	-- Recette supprimée : le lot garde son nom, seul recipe_id est vidé (household_id reste).
	CONSTRAINT "batch_lot_recipe_fk" FOREIGN KEY ("household_id","recipe_id") REFERENCES "public"."recipe"("household_id","id") ON DELETE SET NULL ("recipe_id") ON UPDATE no action
);--> statement-breakpoint
ALTER TABLE "batch_lot" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "batch_lot_child" (
	"household_id" uuid NOT NULL,
	"lot_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	CONSTRAINT "batch_lot_child_lot_id_child_id_pk" PRIMARY KEY("lot_id","child_id"),
	CONSTRAINT "batch_lot_child_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "batch_lot_child_lot_fk" FOREIGN KEY ("household_id","lot_id") REFERENCES "public"."batch_lot"("household_id","id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "batch_lot_child_child_fk" FOREIGN KEY ("household_id","child_id") REFERENCES "public"."child"("household_id","id") ON DELETE cascade ON UPDATE no action
);--> statement-breakpoint
ALTER TABLE "batch_lot_child" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "batch_lot_household_idx" ON "batch_lot" USING btree ("household_id","storage");--> statement-breakpoint
DROP POLICY IF EXISTS "batch_lot_active" ON "batch_lot";--> statement-breakpoint
CREATE POLICY "batch_lot_active" ON "batch_lot" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("batch_lot"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("batch_lot"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);--> statement-breakpoint
DROP POLICY IF EXISTS "batch_lot_child_active" ON "batch_lot_child";--> statement-breakpoint
CREATE POLICY "batch_lot_child_active" ON "batch_lot_child" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("batch_lot_child"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("batch_lot_child"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);
