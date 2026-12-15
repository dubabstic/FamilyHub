-- Prépare PostgreSQL pour FamilyHub (développement local).
-- Exécuté automatiquement par docker-compose au premier démarrage,
-- ou à la main : psql -U postgres -f scripts/db/init.sql
--
-- Deux rôles :
--   familyhub_owner : propriétaire des tables, utilisé UNIQUEMENT pour les migrations.
--   familyhub_app   : utilisé par l'application. Il n'est pas propriétaire des tables,
--                     donc les règles RLS (isolation par foyer) s'appliquent toujours à lui.
-- Les mots de passe ci-dessous sont réservés au développement local.

CREATE ROLE familyhub_owner LOGIN PASSWORD 'familyhub_owner';
CREATE ROLE familyhub_app LOGIN PASSWORD 'familyhub_app' NOBYPASSRLS;

CREATE DATABASE familyhub OWNER familyhub_owner;
CREATE DATABASE familyhub_test OWNER familyhub_owner;

\connect familyhub
CREATE EXTENSION IF NOT EXISTS pgcrypto;
ALTER SCHEMA public OWNER TO familyhub_owner;
GRANT USAGE ON SCHEMA public TO familyhub_app;

\connect familyhub_test
CREATE EXTENSION IF NOT EXISTS pgcrypto;
ALTER SCHEMA public OWNER TO familyhub_owner;
GRANT USAGE ON SCHEMA public TO familyhub_app;
