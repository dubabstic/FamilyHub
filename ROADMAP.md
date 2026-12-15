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

## Phase 3 — Fonctionnalités principales ✅ (15/12/2026, branche `claude/phase-3`)

- [x] Enfants : profils (âge affiché selon l'âge : semaines, mois, ans et mois), historique (infos clés, notes, observations)
- [x] Agenda : événements familiaux, personnels, médicaux, activités ; heures ou journée entière ; lieu, notes ;
      responsables et enfants concernés ; navigation par 2 semaines ; fuseau horaire du foyer
- [x] Repas : recettes avec ingrédients et rayons, favoris, planning de la semaine (recette ou texte libre), enfants concernés
- [x] Courses : listes partagées, rayons, cases à cocher (qui a coché), retrait des cochés, actualisation automatique
      toutes les 10 s, génération depuis les menus (quantités additionnées, sans doublon)
- [x] Tâches : attribution, échéance (retards signalés), priorité, statuts à faire / en cours / terminé
- [x] Table `task_series` prête pour les tâches récurrentes
- [x] 60 tests automatiques, dont l'isolation entre foyers pour chaque module, + parcours complet dans un navigateur

## Phase 4 — Vérification

Tests de parcours complets (Playwright), revue des permissions et de l'isolation, gestion d'erreurs,
documentation d'installation et de mise en ligne.

## Plus tard (hors V1)

Écran des tâches récurrentes, page d'accueil « aujourd'hui », envoi des invitations par email, vérification d'adresse, choix du foyer actif, rôle « aidant »,
synchronisation temps réel, application mobile, suivi sommeil/repas/développement.
