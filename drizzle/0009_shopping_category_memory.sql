CREATE TABLE "shopping_category_memory" (
	"household_id" uuid NOT NULL,
	"item_key" text NOT NULL,
	"category" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shopping_category_memory_household_id_item_key_pk" PRIMARY KEY("household_id","item_key")
);
--> statement-breakpoint
ALTER TABLE "shopping_category_memory" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "shopping_category_memory" ADD CONSTRAINT "shopping_category_memory_household_id_household_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."household"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "shopping_category_memory_active" ON "shopping_category_memory" AS PERMISSIVE FOR ALL TO "familyhub_app" USING ("shopping_category_memory"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid) WITH CHECK ("shopping_category_memory"."household_id" = nullif(current_setting('app.household_id', true), '')::uuid);