# FamilyHub

Application d'organisation familiale pour les parents d'enfants de 0 à 6 ans : un foyer partagé
entre les deux parents, puis agenda, repas, courses, tâches et informations sur les enfants.

> État : **Phase 2 (fondations)** terminée — comptes, foyers, invitation du second parent, rôles,
> isolation entre foyers. Les modules métier arrivent en Phase 3 (voir [ROADMAP.md](ROADMAP.md)).
> L'interface est volontairement neutre : la direction artistique viendra plus tard.

## Prérequis

- Node.js 22 ou plus récent, et pnpm (`corepack enable` l'active)
- Docker (pour la base PostgreSQL locale), ou un PostgreSQL 16 déjà installé

## Installation

```bash
pnpm install
cp .env.example .env.local
# puis remplir BETTER_AUTH_SECRET dans .env.local :
openssl rand -base64 32

docker compose up -d     # démarre PostgreSQL et crée les rôles et les bases
pnpm db:migrate          # crée les tables et les règles d'isolation
pnpm dev                 # http://localhost:3000
```

Sans Docker : exécuter `scripts/db/init.sql` avec un compte administrateur PostgreSQL
(`psql -U postgres -f scripts/db/init.sql`), puis `pnpm db:migrate`.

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
- [ROADMAP.md](ROADMAP.md) : phases et avancement
- [.env.example](.env.example) : variables d'environnement
