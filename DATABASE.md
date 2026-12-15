# Base de données

PostgreSQL 16, schéma décrit en TypeScript avec Drizzle (`src/server/db/schema.ts` rassemble tous les
fichiers `schema.ts`). Migrations SQL versionnées dans `drizzle/`.

## Règles communes

- Identifiants `uuid` (sauf tables Better Auth : `text`).
- `created_at` / `updated_at` en `timestamptz` (UTC) ; affichage dans le fuseau du foyer.
- Chaque table métier a `household_id NOT NULL` + RLS (règle : `household_id = app.household_id`).
- L'âge d'un enfant n'est jamais stocké : il est calculé depuis `birth_date` (`src/lib/dates.ts`).

## Tables en place (Phase 2)

### Comptes (Better Auth, sans `household_id`)

| Table | Contenu |
| --- | --- |
| `user` | id, name, email (unique), email_verified, image |
| `session` | token (unique), expires_at, user_id, ip_address, user_agent |
| `account` | provider_id, account_id, user_id, password (haché par Better Auth) |
| `verification` | jetons temporaires de Better Auth |

### Foyers

| Table | Colonnes principales | Contraintes notables |
| --- | --- | --- |
| `household` | id, name, timezone (défaut `Europe/Paris`) | RLS : foyer actif ; lecture aussi pour ses membres |
| `household_member` | household_id, user_id, role (`owner`/`parent`/`caregiver`), display_name | unique (household_id, user_id) ; unique (household_id, id) pour les liens « même foyer » ; RLS : foyer actif, et lecture de ses propres adhésions |
| `household_invitation` | household_id, email, role, token_hash (unique), invited_by_member_id, expires_at, accepted_at, accepted_by_user_id, revoked_at | FK (household_id, invited_by_member_id) → household_member ; RLS : foyer actif |
| `child` | household_id, first_name, birth_date, notes | unique (household_id, id) ; RLS : foyer actif |

### Fonction

`familyhub_find_invitation(token_hash)` — `SECURITY DEFINER`, exécutable par `familyhub_app` uniquement.
Renvoie l'invitation correspondant exactement à l'empreinte, avec le nom du foyer.

## Tables prévues (Phase 3)

| Module | Tables |
| --- | --- |
| Enfants | `child_entry` (infos clés, notes, observations) |
| Agenda | `event`, `event_assignee`, `event_child` |
| Repas | `recipe`, `recipe_ingredient`, `meal_plan_entry`, `meal_plan_entry_child` |
| Courses | `shopping_list`, `shopping_item` |
| Tâches | `task`, `task_series` (récurrence au format RRULE) |

Décision : un événement « personnel » est visible par tout le foyer (simple étiquette).

## Rôles PostgreSQL

| Rôle | Usage | RLS |
| --- | --- | --- |
| `familyhub_owner` | propriétaire des tables, migrations (`DATABASE_URL_ADMIN`) | non soumis |
| `familyhub_app` | application (`DATABASE_URL`) ; SELECT/INSERT/UPDATE/DELETE uniquement | soumis |

Créés par `scripts/db/init.sql` (mots de passe de développement uniquement). En production, créer ces
deux rôles avec des mots de passe forts avant la première migration.

## Migrations

| Fichier | Contenu |
| --- | --- |
| `0000_init.sql` | tables, contraintes, index, règles RLS |
| `0001_grants_and_invitation_lookup.sql` | droits de `familyhub_app`, fonction `familyhub_find_invitation` |

Procédure pour modifier le schéma :

1. Modifier le `schema.ts` du module (avec `household_id` + `pgPolicy` pour toute nouvelle table).
2. `pnpm db:generate` → relire le SQL généré dans `drizzle/`.
3. `pnpm db:migrate` en local, puis `pnpm test`.
4. En production : sauvegarde de la base **avant** chaque migration.
