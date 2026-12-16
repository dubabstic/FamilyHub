# FamilyHub

Application d'organisation familiale pour les parents d'enfants de 0 à 6 ans : un foyer partagé
entre les deux parents, puis agenda, repas, courses, tâches et informations sur les enfants.

> État : **Phase 4** terminée — V1 fonctionnelle et vérifiée : foyer partagé, agenda, repas, courses,
> tâches et suivi des enfants (voir [ROADMAP.md](ROADMAP.md)).
> Interface : design « Minimaliste premium & organique chaleureux », mobile d'abord (voir [DESIGN.md](DESIGN.md)).

## Prérequis

- Node.js 22 ou plus récent, et pnpm (`corepack enable` l'active)
- Une base PostgreSQL 16 : Postgres.app (Mac), Docker, ou un PostgreSQL déjà installé

## Installation (ordinateur personnel)

1. Installer [Node.js](https://nodejs.org) (version LTS) et une base PostgreSQL, au choix :
   - **Mac, le plus simple** : [Postgres.app](https://postgresapp.com), l'ouvrir et cliquer sur « Initialize » ;
   - ou [Docker Desktop](https://www.docker.com/products/docker-desktop/), ouvert.
2. Dans un terminal, dans le dossier du projet :

```bash
npm install -g pnpm      # une seule fois par ordinateur
pnpm install             # télécharge les dépendances
pnpm local:setup         # crée .env.local, prépare la base, crée les tables
pnpm dev                 # puis ouvrir http://localhost:3000
```

`pnpm local:setup` utilise Docker s'il est ouvert, sinon Postgres.app (ou un `psql` local). Il peut être
relancé sans risque. Pour arrêter : `Ctrl + C` dans le terminal. Pour relancer plus tard : la base ouverte
(Postgres.app ou Docker), puis `pnpm dev`.

### Récupérer une nouvelle version

Après avoir téléchargé une version plus récente du projet : `pnpm install` puis `pnpm db:migrate`
(ou simplement `pnpm local:setup`, qui ne touche pas aux données existantes), puis `pnpm dev`.

### En cas de souci

| Message | Solution |
| --- | --- |
| `EADDRINUSE … 3000` | L'application tourne déjà dans un autre terminal : la fermer, ou ouvrir http://localhost:3000 |
| `ECONNREFUSED … 5432` | La base n'est pas lancée : ouvrir Postgres.app (ou Docker) |
| « Trop de tentatives » à la connexion | Protection anti-piratage : patienter 15 minutes |

## Mise en ligne (Vercel + Neon), quand ce sera le moment

1. Neon : créer un projet en région Europe (Francfort), exécuter `scripts/db/neon-setup.sql` dans son éditeur SQL.
2. Vercel : importer le dépôt, et définir `DATABASE_URL` (rôle `familyhub_app`), `DATABASE_URL_ADMIN`
   (rôle propriétaire fourni par Neon) et `BETTER_AUTH_SECRET`. `BETTER_AUTH_URL` est déduite automatiquement.
   Pour les documents des enfants : `DOCUMENTS_KEY` (`openssl rand -base64 32`), à garder précieusement :
   sans elle, les documents déjà enregistrés sont illisibles. Sans cette variable, la partie Documents reste désactivée.
3. Chaque déploiement applique les migrations avant la construction (`vercel-build`). Région : Francfort (`vercel.json`).

## Commandes utiles

| Commande | Rôle |
| --- | --- |
| `pnpm dev` | Lance l'application en développement |
| `pnpm build` puis `pnpm start` | Version de production |
| `pnpm test` | Tests unitaires et d'intégration (base `familyhub_test`) |
| `pnpm typecheck` | Vérification TypeScript stricte |
| `pnpm lint` | Vérification du code |
| `pnpm db:generate` | Génère une migration après modification d'un schéma |
| `pnpm db:migrate` | Applique les migrations |
| `pnpm db:studio` | Explorateur visuel de la base (rôle propriétaire : à utiliser avec prudence) |

Les tests utilisent la base `familyhub_test` créée par `scripts/db/init.sql`. Ils vident cette base
à chaque test : ne jamais pointer `TEST_DATABASE_URL*` vers une base contenant de vraies données.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) : organisation du code et règles d'isolation par foyer
- [DATABASE.md](DATABASE.md) : tables, relations, migrations
- [DESIGN.md](DESIGN.md) : couleurs, polices, composants de l'interface
- [ROADMAP.md](ROADMAP.md) : phases et avancement
- [.env.example](.env.example) : variables d'environnement
