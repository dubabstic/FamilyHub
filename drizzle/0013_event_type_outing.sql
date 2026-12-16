-- 0013 (et non 0012) : 0012 est réservé à la branche des documents de l'enfant.
ALTER TYPE "public"."event_type" ADD VALUE IF NOT EXISTS 'outing';
