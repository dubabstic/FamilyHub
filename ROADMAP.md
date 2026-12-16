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

## Phase 4 — Vérification ✅ (15/12/2026, branche `claude/phase-4`)

- Revue des permissions : chaque fonction de service vérifie le droit requis ; un test passe en revue
  toutes les écritures avec un rôle en lecture seule, et toutes les actions réservées au propriétaire avec un parent.
- Isolation entre foyers : relecture de chaque requête (filtre `household_id` + RLS) ; parcours navigateur
  où une autre famille tente d'ouvrir une fiche par son adresse, et où un membre retiré perd l'accès.
- Corrections :
  - **limite anti-force brute** à la connexion (10 essais / 15 min par email, 30 par adresse IP)
    et à l'inscription (10 / heure par IP) : le limiteur de Better Auth ne s'applique pas aux Server Actions ;
  - les formulaires **gardent ce qui a été tapé** après une erreur (React les vidait) ;
  - **en-têtes de sécurité** (pas d'affichage dans un cadre, pas de fuite d'adresse vers d'autres sites) ;
  - la liste des membres et des invitations vérifie aussi les droits côté serveur.
- Gestion d'erreurs vérifiée : pages introuvables (404) pour toute adresse invalide, paramètres de date absurdes,
  formulaires invalides, invitation ouverte avec un autre compte ou déjà utilisée, déconnexion.
- 65 tests automatiques ; parcours navigateur Phase 3 (16 étapes) et Phase 4 (25 vérifications) réussis.

## Design ✅ (15/12/2026, branche `claude/design`)

Direction « Minimaliste premium & organique chaleureux » appliquée à tous les écrans, sans toucher à la logique
métier : jetons de couleur et polices, navigation mobile (barre du bas) et ordinateur (menu latéral), nouvel
écran **Accueil** (résumé du jour, à venir, à faire), agenda par jour avec filtre par membre, repas en onglets,
courses avec progression, tâches en 3 onglets, fiche enfant en onglets. Détails et écarts : [DESIGN.md](DESIGN.md).

## Améliorations demandées par la famille (15/12/2026, branche `claude/modifs-en-direct`)

- [x] Agenda : vue Mois, en plus de la vue Semaine
- [x] Semaine de crèche : qui dépose et qui va rechercher l'enfant, sans rien écrire ; reprise de la semaine précédente
- [x] Composer un repas : légumes, féculent, protéine ; bouton « Mélanger » (associations proches des 30 idées de départ,
      sans répéter les 2 dernières semaines) ; aliments ajoutés aux courses depuis les menus
- [x] Animations (Motion) : pastille qui glisse, appui sur les boutons et cartes, cases cochées, filtre par personne,
      tiroirs de création ; respect du réglage « réduire les animations »
- [x] Repas : la carte d'un jour s'ouvre pour faire le menu sur place (aliments, recette ou texte libre) ;
      un repas déjà prévu peut être modifié

## Batch cooking bébé ✅ (16/12/2026)

- [x] Recettes : « recette bébé », repas ou goûter, taille d'une portion (ex. 150 g)
- [x] Calculateur « Pour combien de portions ? » sur chaque recette : quantités recalculées, ajout aux courses
- [x] Onglet **Batch** : lots rangés au frigo / au congélateur, par enfant, portions restantes
- [x] Nouvelle session : portions au frigo + au congélateur, ingrédients recalculés, envoi facultatif aux courses
- [x] « Servir 1 portion » d'un clic, ajout au planning du jour coché par défaut (ligne Bébé), « +1 » pour corriger
- [x] Repère doux d'âge des lots (plus de 2 jours au frigo, plus de 3 mois au congélateur) et conseils d'organisation,
      avec la mention « ne remplacent pas l'avis d'un professionnel de santé »

## Plus tard (hors V1)

Import de l'agenda Apple (reporté).


Écran des tâches récurrentes, notifications, photos (enfants, plats), taille et poids des enfants, envoi des invitations par email, vérification d'adresse, choix du foyer actif, rôle « aidant »,
synchronisation temps réel, application mobile, suivi sommeil/repas/développement.
