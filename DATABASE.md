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
| `auth_rate_limit` | compteurs anti-force brute : clé = empreinte de l'email ou de l'IP, nombre d'essais, début de fenêtre (Phase 4) |

### Foyers

| Table | Colonnes principales | Contraintes notables |
| --- | --- | --- |
| `household` | id, name, timezone (défaut `Europe/Paris`), home_color (couleur du bandeau V2, défaut `prune`) | RLS : foyer actif ; lecture aussi pour ses membres |
| `household_member` | household_id, user_id, role (`owner`/`parent`/`caregiver`), display_name | unique (household_id, user_id) ; unique (household_id, id) pour les liens « même foyer » ; RLS : foyer actif, et lecture de ses propres adhésions |
| `household_invitation` | household_id, email, role, token_hash (unique), invited_by_member_id, expires_at, accepted_at, accepted_by_user_id, revoked_at | FK (household_id, invited_by_member_id) → household_member ; RLS : foyer actif |
| `child` | household_id, first_name, birth_date, notes | unique (household_id, id) ; RLS : foyer actif |

### Fonction

`familyhub_find_invitation(token_hash)` — `SECURITY DEFINER`, exécutable par `familyhub_app` uniquement.
Renvoie l'invitation correspondant exactement à l'empreinte, avec le nom du foyer.

## Tables métier (Phase 3)

Toutes : `household_id` + RLS « foyer actif ». Les liens entre tables passent par des clés étrangères
composites `(household_id, …)` : un lien entre deux foyers est impossible.

| Module | Table | Colonnes principales | Notes |
| --- | --- | --- | --- |
| Enfants | `child_entry` | child_id, kind (`key_info`/`note`/`observation`), title, body, occurred_on, author_member_id | supprimée avec l'enfant ; auteur mis à NULL s'il quitte le foyer |
| Agenda | `event` | title, type (`family`/`personal`/`medical`/`activity`), starts_at, ends_at, all_day, location, notes, created_by_member_id | dates en UTC ; « journée entière » = minuit du foyer |
| Agenda | `event_assignee` | event_id, member_id | responsables (plusieurs possibles) |
| Agenda | `event_child` | event_id, child_id | enfants concernés |
| Crèche | `childcare_run` | child_id, day, kind (`drop_off`/`pick_up`), member_id | un seul responsable par trajet ; pas de ligne = pas de trajet ; supprimée avec l'enfant ou le membre |
| Repas | `recipe` | name, instructions, prep_minutes, servings, is_favorite, for_baby, moment (`meal`/`snack`), portion_size, portion_unit | `servings` = portions que donne la recette, base du calcul des quantités |
| Repas | `recipe_ingredient` | recipe_id, name, quantity, unit, category (rayon) | |
| Repas | `meal_plan_entry` | day, slot (`breakfast`/`lunch`/`snack`/`dinner`), recipe_id, label, notes | `label` garde le nom si la recette est supprimée |
| Repas | `meal_plan_entry_child` | entry_id, child_id | |
| Repas | `food` | name, food_group (`vegetable`/`starch`/`protein`/`fruit`), category (rayon), is_hidden | liste de départ créée d'office (`src/modules/meals/foods.ts`) ; nom unique par foyer |
| Repas | `meal_plan_entry_food` | entry_id, food_id | aliments d'un repas composé |
| Batch | `batch_lot` | recipe_id, label, moment (`meal`/`snack`), storage (`fridge`/`freezer`), prepared_on, portions_made, portions_left, portion_size, portion_unit, notes | `0 ≤ portions_left ≤ portions_made ≤ 100` (contrainte) ; recette supprimée → `recipe_id` à NULL, `label` garde le nom |
| Batch | `batch_lot_child` | lot_id, child_id | enfants d'un lot ; supprimé avec le lot ou l'enfant |
| Courses | `shopping_list` | name, archived_at | une liste « Courses » est créée d'office |
| Courses | `shopping_item` | list_id, name, quantity, unit, category, from_meal_plan, checked_at, checked_by_member_id | |
| Tâches | `task` | title, description, status (`todo`/`in_progress`/`done`), priority (`low`/`normal`/`high`), due_on, assignee_member_id, completed_at, series_id | |
| Tâches | `task_series` | title, rule (RRULE), priority, assignee_member_id, next_occurrence_on, active | prête pour la récurrence ; pas encore d'écran |
| Enfants | `child_document` | child_id, title, category (`identity`/`health`/`insurance`/`school`/`other`), mime_type, size_bytes, expires_on, uploaded_by_member_id, key_version, iv, content | fichier **chiffré** (AES-256-GCM, clé hors base) ; supprimé avec l'enfant |
| Enfants | `child_document_access` | child_id, document_title, action (`upload`/`view`/`download`/`delete`), member_id, at | journal ; `familyhub_app` n'a ni UPDATE ni DELETE dessus |

Rayons des courses : liste fixe dans `src/modules/shopping/categories.ts`.

Quand un membre quitte le foyer, ce qu'il a créé reste ; les colonnes qui le désignent passent à NULL
(`ON DELETE SET NULL (colonne)`, PostgreSQL 15+, ajouté à la main dans les migrations concernées).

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
| `0002_child_entries.sql` | historique des enfants |
| `0003_calendar.sql` | agenda |
| `0004_meals_and_shopping.sql` | recettes, planning des repas, listes de courses |
| `0005_tasks.sql` | tâches et séries récurrentes |
| `0006_auth_rate_limit.sql` | limite anti-force brute |
| `0007_childcare.sql` | semaine de crèche |
| `0008_foods.sql` | aliments et repas composés |
| `0009` à `0015` | mémoire des rayons, repas adultes, couleur d'accueil, documents de l'enfant, sorties, reclassement, admin |
| `0016_batch_cooking.sql` | batch cooking bébé : infos de portion des recettes, `batch_lot`, `batch_lot_child` (idempotente) |

Procédure pour modifier le schéma :

1. Modifier le `schema.ts` du module (avec `household_id` + `householdPolicy(...)` pour toute nouvelle table).
   Un test vérifie automatiquement que toute table avec `household_id` a bien RLS et une règle.
2. `pnpm db:generate` → relire le SQL généré dans `drizzle/`.
3. `pnpm db:migrate` en local, puis `pnpm test`.
4. En production : sauvegarde de la base **avant** chaque migration.
