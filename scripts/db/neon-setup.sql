-- Préparation d'une base Neon (ou de tout PostgreSQL hébergé) pour FamilyHub.
-- À exécuter UNE fois dans l'éditeur SQL de Neon, avant le premier déploiement.
-- Remplacer CHOISIR_UN_MOT_DE_PASSE par un mot de passe long (lettres et chiffres uniquement).
--
-- Le rôle propriétaire de la base fourni par Neon (ex. neondb_owner) sert aux migrations
-- (DATABASE_URL_ADMIN). Le rôle ci-dessous sert à l'application (DATABASE_URL) : il n'est pas
-- propriétaire des tables, donc l'isolation par foyer (RLS) s'applique toujours à lui.
CREATE ROLE familyhub_app LOGIN PASSWORD 'CHOISIR_UN_MOT_DE_PASSE' NOBYPASSRLS;
GRANT CONNECT ON DATABASE neondb TO familyhub_app;
