-- Page Admin (lecture seule) : liste des inscrits pour l'administrateur de l'app.
-- Fonction SECURITY DEFINER : elle lit par-dessus les règles RLS, mais ne renvoie que des
-- informations de compte (nom, e-mail, dates, foyer, nombre de membres), aucun contenu des foyers.
-- L'application ne l'appelle qu'après avoir vérifié ADMIN_EMAILS côté serveur.
CREATE OR REPLACE FUNCTION public.admin_overview()
RETURNS TABLE (
  user_name text,
  email text,
  signed_up_at timestamptz,
  last_seen_at timestamptz,
  household_name text,
  role text,
  member_count integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    u.name,
    u.email,
    u.created_at,
    (SELECT max(s.updated_at) FROM "session" s WHERE s.user_id = u.id),
    h.name,
    m.role::text,
    (SELECT count(*)::integer FROM household_member mm WHERE mm.household_id = h.id)
  FROM "user" u
  LEFT JOIN household_member m ON m.user_id = u.id
  LEFT JOIN household h ON h.id = m.household_id
  ORDER BY u.created_at DESC, h.name;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.admin_overview() FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.admin_overview() TO familyhub_app;
