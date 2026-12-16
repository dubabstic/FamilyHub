ALTER TABLE "meal_plan_entry" ADD COLUMN "for_adults" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Repas déjà prévus : ceux sans enfant coché vont dans la ligne Adultes, les autres dans la ligne Bébé.
UPDATE "meal_plan_entry" SET "for_adults" = true
WHERE NOT EXISTS (SELECT 1 FROM "meal_plan_entry_child" c WHERE c."entry_id" = "meal_plan_entry"."id");
