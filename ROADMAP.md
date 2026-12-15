# Feuille de route

## Phase 1 — Analyse et préparation ✅ (15/12/2026)

Architecture, modèle de données, dépendances et risques validés.

## Phase 2 — Fondations ✅ (15/12/2026)

- [x] Projet Next.js 16 + TypeScript strict, Tailwind, ESLint
- [x] PostgreSQL (Docker), Drizzle, migrations versionnées
- [x] Isolation par foyer : RLS + rôle applicatif dédié + clés étrangères « même foyer »
- [x] Comptes : inscription, connexion, déconnexion (Better Auth)
- [x] Création du foyer, invitation du second parent par lien, rôles owner / parent, retrait d'un membre
- [x] Table `child` prête (écrans en Phase 3)
- [x] 30 tests automatiques (permissions, invitations, isolation entre deux foyers) + parcours vérifié dans un navigateur

## Phase 3 — Fonctionnalités principales (à venir, dans cet ordre)

1. Gestion familiale : profils des enfants (prénom, date de naissance, âge affiché)
2. Agenda partagé
3. Repas : recettes, favoris, planning
4. Liste de courses (dont génération depuis les menus)
5. Tâches (puis récurrence)
6. Informations sur les enfants : historique, notes, observations

## Phase 4 — Vérification

Tests de parcours complets (Playwright), revue des permissions et de l'isolation, gestion d'erreurs,
documentation d'installation et de mise en ligne.

## Plus tard (hors V1)

Envoi des invitations par email, vérification d'adresse, choix du foyer actif, rôle « aidant »,
synchronisation temps réel, application mobile, suivi sommeil/repas/développement.
