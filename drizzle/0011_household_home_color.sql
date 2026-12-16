ALTER TABLE "household" ADD COLUMN IF NOT EXISTS "home_color" text DEFAULT 'prune' NOT NULL;--> statement-breakpoint
-- Filet de sécurité : si la base a reçu l'ancienne migration « repas » d'une prévisualisation,
-- le migrateur saute 0009 (date plus ancienne). On recrée donc ici, sans rien écraser,
-- la table des rayons retenus (0009) si elle manque.
CREATE TABLE IF NOT EXISTS "shopping_category_memory" (
	"household_id" uuid NOT NULL,
	"item_key" text NOT NULL,
	"category" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shopping_category_memory_household_id_item_key_pk" PRIMARY KEY("household_id","item_key")
);--> statement-breakpoint
ALTER TABLE "shopping_category_memory" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shopping_category_memory_household_id_household_id_fk') THEN
    ALTER TABLE "shopping_category_memory" ADD CONSTRAINT "shopping_category_memory_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'shopping_category_memory' AND policyname = 'shopping_category_memory_active') THEN
    CREATE POLICY "shopping_category_memory_active" ON "shopping_category_memory" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("shopping_category_memory"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("shopping_category_memory"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);
  END IF;
END $$;
