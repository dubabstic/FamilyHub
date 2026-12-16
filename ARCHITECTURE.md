# Architecture

FamilyHub est **une seule application Next.js** (interface + serveur) découpée en couches et en modules
métier. Chaque requête suit toujours le même chemin, ce qui rend la vérification du foyer impossible à oublier.

## Pile technique

| Brique | Choix | Pourquoi |
| --- | --- | --- |
| Application | Next.js 16 (App Router) + React 19 | Interface et serveur dans un même projet |
| Langage | TypeScript 6, mode strict (+ `noUncheckedIndexedAccess`) | Erreurs détectées avant l'exécution |
| Base | PostgreSQL 16 avec Row Level Security | Isolation des foyers garantie par la base elle-même |
| Accès base | Drizzle ORM 0.45 + `pg` | Proche du SQL, règles RLS déclarées dans le schéma |
| Authentification | Better Auth 1.7 (email + mot de passe) | Sessions stockées dans notre base, aucune donnée chez un tiers |
| Validation | Zod 4, systématique côté serveur | Aucune donnée reçue n'est utilisée sans vérification |
| Interface | Tailwind CSS 4, composants neutres | Fonctionnel uniquement ; design plus tard |
| Tests | Vitest (unitaires + intégration sur vraie base) | Isolation et permissions vérifiées automatiquement |

Décisions validées le 15/12/2026. Hébergement prévu : Vercel (région Francfort) + Neon PostgreSQL (UE).

## Les couches

```
Écrans (src/app)               affichent et envoient, aucune règle métier
   │
Points d'entrée                Server Actions (src/modules/*/actions.ts) ; plus tard /api/v1 pour le mobile
   │                           → session vérifiée, erreurs converties en messages (src/server/action.ts)
Contexte du foyer  [contrôle 1]  src/server/context.ts : utilisateur + foyer + rôle de la requête
   │
Services métier                src/modules/*/service.ts : règles, validation Zod, permissions
   │
Accès aux données              src/modules/*/repository.ts, toujours dans withHousehold()
   │
PostgreSQL + RLS   [contrôle 2]  la base refuse toute ligne d'un autre foyer
```

## Isolation entre foyers (règle n°1)

1. **Toute donnée métier porte `household_id`.**
2. **Toute lecture/écriture passe par `withHousehold(scope, fn)`** (`src/server/db/tenant.ts`) : une
   transaction qui déclare à PostgreSQL le foyer actif (`app.household_id`) et l'utilisateur (`app.user_id`).
3. **Les règles RLS** (déclarées avec `pgPolicy` dans les fichiers `schema.ts`) n'autorisent que les lignes
   du foyer actif, en lecture comme en écriture. Une requête sans filtre ne voit donc rien d'autre.
4. **Deux rôles PostgreSQL** : `familyhub_app` (l'application, non propriétaire des tables, donc soumis à RLS)
   et `familyhub_owner` (migrations uniquement). L'application ne se connecte jamais avec le second.
5. **Clés étrangères « même foyer »** : une table qui pointe vers une autre inclut `household_id` dans la clé
   (ex. `household_invitation (household_id, invited_by_member_id)`). Un lien entre deux foyers est impossible.
6. **Seule exception contrôlée** : la fonction SQL `familyhub_find_invitation(token_hash)` lit une invitation
   par l'empreinte de son jeton (la personne invitée n'est pas encore membre). Elle ne renvoie que cette
   invitation.
7. **Tests** : `tests/integration/isolation.test.ts` crée deux foyers et vérifie ces protections une à une.

Pour tout nouveau module : `household_id` + `householdPolicy(...)` sur chaque table, accès uniquement via
`withHousehold`, et un test d'isolation. Un test échoue si une table avec `household_id` n'a pas de règle RLS.

## Permissions

Rôles fixes par foyer, définis dans `src/server/permissions.ts` (pas en base) :

| Droit | owner | parent | caregiver (futur) |
| --- | --- | --- | --- |
| Lire le contenu | oui | oui | oui |
| Modifier le contenu | oui | oui | non |
| Inviter / retirer des membres | oui | non | non |
| Renommer le foyer | oui | non | non |
| Documents privés des enfants (voir, ajouter, supprimer) | oui | oui | non |

Le propriétaire ne peut pas être retiré, ni se retirer lui-même. Les droits sont vérifiés dans les
services (pas seulement en masquant des boutons) : `tests/integration/permissions-matrix.test.ts` le contrôle.

## Connexion : protections

- Mots de passe de 10 à 128 caractères, hachés par Better Auth ; sessions de 30 jours stockées en base.
- **Limite de tentatives** (`src/server/auth/rate-limit.ts`, table `auth_rate_limit`) : 10 essais de connexion
  par email et 30 par adresse IP sur 15 minutes, 10 inscriptions par IP et par heure. Les compteurs sont
  en base (fonctionne avec plusieurs serveurs) et ne contiennent que des empreintes, jamais l'email en clair.
  Revers connu : quelqu'un qui connaît l'email d'un parent peut bloquer sa connexion 15 minutes.
- **En-têtes de sécurité** (`next.config.ts`) : interdiction d'afficher l'app dans un cadre, `Referrer-Policy:
  same-origin` (un lien d'invitation n'est jamais transmis à un autre site), `nosniff`.

## Documents privés des enfants

Carte ISI+, vignettes de mutuelle, carnet de vaccins… (`src/modules/child-documents/`).

- Fichiers rangés dans la base (table `child_document`), **chiffrés** en AES-256-GCM par l'app avant
  d'y entrer. Clé : variable `DOCUMENTS_KEY`, hors de la base. Le foyer et l'id du document sont liés
  au chiffré : une copie vers une autre ligne ou un autre foyer est illisible.
- Aucune adresse publique : le fichier ne sort que par `/enfants/[id]/documents/[docId]/fichier`, après
  contrôle de la session, du foyer (RLS), du rôle (parents seulement) et du « coffre » ouvert.
- Coffre : même connecté, il faut retaper son mot de passe (cookie signé, lié à la session, 10 minutes).
  5 essais par quart d'heure au maximum.
- Contrôle du vrai type (JPEG, PNG, PDF ; 10 Mo max.). Les photos sont réduites et redessinées dans le
  navigateur, et le serveur retire encore les blocs EXIF / texte (GPS, modèle du téléphone).
- Journal `child_document_access` (ajout, ouverture, téléchargement, suppression) : l'application ne
  peut ni le modifier ni l'effacer. Réponses `no-store` : rien dans les caches.
- « Téléphone perdu » : bouton qui déconnecte tous les autres appareils.

## Invitations

- Jeton aléatoire de 256 bits ; **seule son empreinte SHA-256 est stockée**.
- Valable 7 jours, usage unique (marquage atomique), annulable, liée à l'adresse email invitée.
- Une nouvelle invitation pour la même adresse annule la précédente.
- En V1, pas d'envoi d'email : le propriétaire copie le lien et le transmet (SMS, messagerie).

## Choix volontaires de la V1

- **Pas de cache des données familiales** (`cacheComponents` désactivé) : chaque page lit les données à jour,
  ce qui évite tout risque de servir les données d'un foyer à un autre.
- **Un seul foyer actif** : si un utilisateur appartient à plusieurs foyers, le plus ancien est utilisé.
- **Adresse email non vérifiée** (pas de service d'email) : acceptable car une invitation exige aussi le lien secret.
- Pas de temps réel, de file d'attente ni de notifications : les services centralisent toutes les écritures,
  ce qui permettra de les brancher plus tard sans refonte. En attendant, la liste de courses se met à jour
  toute seule toutes les 10 secondes et au retour sur l'onglet (`AutoRefresh`).
- Cocher un article est une seule mise à jour atomique : deux parents peuvent agir en même temps sans se gêner.

## Organisation des dossiers

```
src/app/            pages : (auth)/connexion, (auth)/inscription, bienvenue, invitation/[token],
                    (app)/agenda, repas, courses, taches, enfants, famille
src/modules/<m>/    households, children, calendar, meals, shopping, tasks
                    chacun : schema.ts, validation.ts, repository.ts, service.ts, actions.ts, labels.ts
src/server/         auth/, db/ (client, tenant, rls, schema), context.ts, permissions.ts, errors.ts, env.ts
src/components/ui/  design system (voir DESIGN.md) : navigation, cartes, barre famille, semaine…
src/lib/            dates (âge, fuseaux), jetons, redirections sûres
drizzle/            migrations SQL versionnées
scripts/            init.sql (rôles et bases), migrate.ts
tests/              unit/, integration/
```

## Gestion des erreurs

Les services lèvent des `AppError` typées (`src/server/errors.ts`) avec un message en français.
`runAction` les convertit en résultat `{ ok: false, message, fieldErrors }` affiché dans le formulaire ;
toute autre erreur est journalisée côté serveur et remplacée par un message générique.
Les formulaires gardent les valeurs saisies en cas d'erreur (`src/components/ui/keep-values.ts`).
Une adresse invalide ou appartenant à un autre foyer affiche la page « introuvable » (404), sans
révéler si l'élément existe ailleurs.
