-- Prépare PostgreSQL pour FamilyHub (développement local).
-- Exécuté automatiquement par docker-compose au premier démarrage, par `pnpm local:setup`
-- avec Postgres.app, ou à la main : psql -d postgres -f scripts/db/init.sql
-- Peut être relancé sans risque : ce qui existe déjà est conservé.
--
-- Deux rôles :
--   familyhub_owner : propriétaire des tables, utilisé UNIQUEMENT pour les migrations.
--   familyhub_app   : utilisé par l'application. Il n'est pas propriétaire des tables,
--                     donc les règles RLS (isolation par foyer) s'appliquent toujours à lui.
-- Les mots de passe ci-dessous sont réservés au développement local.

SELECT 'CREATE ROLE familyhub_owner LOGIN PASSWORD ''familyhub_owner'''
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'familyhub_owner') \gexec
SELECT 'CREATE ROLE familyhub_app LOGIN PASSWORD ''familyhub_app'' NOBYPASSRLS'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'familyhub_app') \gexec

SELECT 'CREATE DATABASE familyhub OWNER familyhub_owner'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'familyhub') \gexec
SELECT 'CREATE DATABASE familyhub_test OWNER familyhub_owner'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'familyhub_test') \gexec

\connect familyhub
ALTER SCHEMA public OWNER TO familyhub_owner;
GRANT USAGE ON SCHEMA public TO familyhub_app;

\connect familyhub_test
ALTER SCHEMA public OWNER TO familyhub_owner;
GRANT USAGE ON SCHEMA public TO familyhub_app;
