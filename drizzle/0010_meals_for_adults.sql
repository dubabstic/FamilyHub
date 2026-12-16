-- Idempotente : une prévisualisation Vercel de la branche « repas » a déjà pu ajouter cette colonne
-- sur la base de production (sous l'ancien nom 0009_meals_for_adults). Dans ce cas, rien n'est refait,
-- et surtout le classement Adultes / Bébé déjà fait n'est pas recalculé.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'meal_plan_entry' AND column_name = 'for_adults'
  ) THEN
    ALTER TABLE "meal_plan_entry" ADD COLUMN "for_adults" boolean DEFAULT false NOT NULL;
    -- Repas déjà prévus : ceux sans enfant coché vont dans la ligne Adultes, les autres dans la ligne Bébé.
    UPDATE "meal_plan_entry" SET "for_adults" = true
    WHERE NOT EXISTS (SELECT 1 FROM "meal_plan_entry_child" c WHERE c."entry_id" = "meal_plan_entry"."id");
  END IF;
END $$;
