-- Droits du rôle applicatif : lecture/écriture des données, jamais de modification du schéma.
-- Le rôle familyhub_app n'est pas propriétaire des tables : les règles RLS s'appliquent donc toujours à lui.
GRANT USAGE ON SCHEMA public TO familyhub_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO familyhub_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO familyhub_app;--> statement-breakpoint

-- Lecture d'une invitation à partir de l'empreinte de son jeton.
-- La personne invitée n'est pas encore membre du foyer : RLS l'empêcherait de lire l'invitation.
-- Cette fonction (exécutée avec les droits du propriétaire) ne renvoie que l'invitation
-- correspondant exactement au jeton présenté, et le strict nécessaire pour l'afficher.
CREATE FUNCTION public.familyhub_find_invitation(p_token_hash text)
RETURNS TABLE (
  id uuid,
  household_id uuid,
  household_name text,
  email text,
  role public.household_role,
  expires_at timestamptz,
  accepted_at timestamptz,
  revoked_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT i.id, i.household_id, h.name, i.email, i.role, i.expires_at, i.accepted_at, i.revoked_at
  FROM public.household_invitation i
  JOIN public.household h ON h.id = i.household_id
  WHERE i.token_hash = p_token_hash
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.familyhub_find_invitation(text) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.familyhub_find_invitation(text) TO familyhub_app;
