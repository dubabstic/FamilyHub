# Design system — FamilyHub

Direction : **Minimaliste premium** (structure, lisibilité, en-tête prune) + **Organique chaleureux**
(fonds sable, accents corail, pastilles pastel, illustrations douces réservées aux moments clés).
Brief d'origine : le DESIGN.md fourni par Simon le 15/12/2026.

## Jetons (`src/app/globals.css`)

Tailwind 4 se configure dans le bloc `@theme` de `globals.css` (il n'y a plus de `tailwind.config.ts`).
Les composants n'utilisent **que** ces jetons, jamais une couleur en dur.

| Rôle | Jeton | Valeur |
| --- | --- | --- |
| Fond principal | `canvas` | `#FAF8F5` |
| Cartes, barre du bas | `surface` | `#FFFFFF` |
| Zones secondaires, champs | `muted` | `#F3EFEA` |
| En-tête prune | `plum` | `#2D1E3E` |
| Texte principal / secondaire / atténué | `ink`, `ink-soft`, `ink-faint` | `#2D1E3E`, `#6E6578`, `#9E96A6` |
| Bordure | `line` | `#EAE4DC` |
| Accent (CTA, actif) / survol / fond léger | `accent`, `accent-hover`, `accent-soft` | `#FF7A59`, `#F26644`, `#FFF0EB` |
| Santé, tâche validée | `health`, `health-soft` | `#1FA382`, `#E6F6F2` |
| Enfants, notes | `kids`, `kids-soft` | `#8B6CD9`, `#F3EEFF` |
| Famille | `family`, `family-soft` | `#FF7A59`, `#FFF0EB` |
| Repas, courses | `meals`, `meals-soft` | `#E09F24`, `#FEF6E4` |
| Logistique, personnel | `school`, `school-soft` | `#4D82E5`, `#EBF2FE` |

Polices : **Plus Jakarta Sans** 600/700 pour les titres (`font-heading`, interlettrage -0,02em) et **Inter**
400/500/600 pour le texte, chargées par `next/font` (servies par l'app, aucun appel à Google côté visiteur).
Tailles : `text-h1` 24 px, `text-h2` 16 px, `text-h3` 15 px, `text-meta` 13 px, `text-badge` 11 px.
Cartes `rounded-2xl` + bordure `line` + `shadow-card` ; badges d'icône 40×40 `rounded-xl` ; boutons
`rounded-full`, 44 px de haut minimum ; avatars 44 px avec anneau de couleur ; page `px-5`, sections espacées de 20 px.

## Composants (`src/components/ui/`)

| Composant | Fichier | Rôle |
| --- | --- | --- |
| `FamilyBar` | `family-bar.tsx` | Avatars du foyer (parents + enfants) ; filtre l'agenda, second appui = toute la famille |
| `WeekStrip` | `week-strip.tsx` | 7 pilules Lun → Dim, jour actif corail, point sous les jours occupés |
| `MonthGrid` | `month-grid.tsx` | Mois entier : points de couleur sur téléphone, titres dès 640 px ; un appui choisit le jour |
| `ChildcareCard` | `childcare-card.tsx` | Trajets de crèche du jour en toutes lettres (agenda, accueil) |
| `EventCard`, `IconBadge` | `event-card.tsx` | Carte agenda/activité : badge pastel, titre, horaire, lieu, responsables |
| `ProgressRing`, `ProgressBar` | `progress.tsx` | Indicateurs doux (courses) |
| `SegmentedTabs` | `segmented-tabs.tsx` | Onglets en pilule (repas, tâches, fiche enfant) ; l'onglet vit dans l'adresse |
| `BottomNav`, `SidebarNav` | `app-nav.tsx` | Mobile : Accueil, Agenda, Repas, Courses, Plus (Tâches, Enfants, Famille). Ordinateur ≥ 1024 px : menu latéral 240 px |
| `Avatar` | `avatar.tsx` | Initiales + couleur stable par personne |
| `RoundCheck` | `round-check.tsx` | Case ronde 22 px, verte une fois cochée, mise à jour immédiate |
| `Disclosure` | `form.tsx` | Formulaires secondaires repliés par défaut (écrans épurés) |
| `SheetButton` | `sheet.tsx` | Création d'un événement, d'une tâche ou d'un article : tiroir du bas sur téléphone, fenêtre centrée dès 640 px |
| `PressLink`, `PressButton` | `press.tsx` | Lien ou bouton qui s'enfonce légèrement à l'appui |
| `PillGroup`, `PillLink`, `PillButton`, `Pill` | `sliding-pill.tsx` | Pastille active qui glisse (onglets, jours, barre du bas) |
| `AnimatedList` | `animated-list.tsx` | Liste qui apparaît en fondu et se réorganise sans saut |
| Illustrations, logo | `illustrations.tsx` | SVG « flat » aux couleurs du thème (accueil, listes vides, connexion) |

Catégories → icône + couleur : `category-style.ts` (ex. médical = santé verte, activité = enfants violet).
Icônes : Lucide (`lucide-react`). Animations : Motion (`motion/react`).

## Animations

Interface vivante et tactile, sans ralentir l'usage. Réglages dans `motion-tokens.ts`.

- Sobre : pas d'animation décorative, pas de rebond marqué, pas d'effet de défilement.
- Durées : appui et case cochée 120 à 160 ms ; onglets, cartes et filtres 180 à 240 ms ; tiroirs 240 à 300 ms.
- Courbes : ressort `stiffness: 380, damping: 32` pour les éléments interactifs ; `[0.22, 1, 0.36, 1]` pour les apparitions.
- Seuls `transform` et `opacity` sont animés par Motion.
- `MotionProvider` (mise en page racine) coupe les mouvements si l'appareil demande de « réduire les animations ».
- Rien ne s'anime au premier affichage d'une page.

## Écarts volontaires avec le brief

Pour ne pas « inventer de fausses fonctionnalités » :

- **Pas de cloche de notification** : les notifications n'existent pas encore. L'avatar de la personne connectée la remplace.
- **Pas de photos** (plats, enfants) : l'envoi d'images n'existe pas. Icônes de catégorie et initiales à la place.
- **Fiche enfant** : onglets Infos / Suivi / Notes branchés sur les données existantes (infos clés, observations,
  notes). Taille et poids ne sont pas encore enregistrés dans l'app.
- **Sélecteur de foyer** : un seul foyer actif en V1, le menu affiche donc son nom.
- **Shadcn UI non utilisé** : composants écrits directement en Tailwind, pour limiter les dépendances.
- Seule valeur de couleur hors CSS : `themeColor` dans `app/layout.tsx` (exigé par Next.js en texte).
- Captures de l'interface : `docs/captures/`.

## V1 / V2 (refonte en cours)

- La V1 est sauvegardée telle quelle sur la branche `backup/design-v1`.
- Réglage « Apparence » dans la page Famille : Actuel (V1) / Nouveau (V2). Mémorisé sur l'appareil
  (`localStorage`, clé `familyhub:ui-version`), sans rien en base. V1 par défaut.
- La version est posée sur `<html data-ui-version="v1|v2">` avant l'affichage (script de `app/layout.tsx`),
  sans « flash » au chargement. Les styles V2 se limitent à `[data-ui-version="v2"]` ; les composants
  peuvent lire la version avec `useUiVersion()` (`components/ui/ui-version.tsx`).
- Basculer sur V1 restaure l'interface actuelle à 100 % : rien de la V1 n'est modifié.

### Étape 2 (fondations V2)

- Jetons V2 dans `globals.css`, bloc `[data-ui-version="v2"]` : mêmes noms, nouvelles valeurs (canvas `#FAF7F2`,
  prune `#261935`, corail `#F46A47`, pastilles plus contrastées, ombre `0 8px 24px -6px`), titres 32 px ExtraBold.
  Nouvelles tailles `text-display` (40 px) et `text-eyebrow` (11 px). Variante Tailwind `v2:` pour le reste.
- `components/ui-v2/` : `FamilyHubLogo` (logo « Galets », vertical avec « La maison en harmonie », horizontal, symbole),
  `V1Only` / `V2Only`, `HomeColorPicker`.
- Écart volontaire : logo Galets choisi par Simon (le brief V2 décrivait un autre logo). Le motif de fond a été
  essayé puis retiré à sa demande (voir « Retouches » plus bas).

### Étape 3 (éléments communs en V2, classes `v2:` uniquement)

- `Avatar` : anneau 2,5 px ; `FamilyBar` : avatars 52 px. `WeekStrip` : jours en micro-labels, numéros 18 px gras.
- `EventCard` : barre de couleur de la catégorie à gauche, badge 46 px, heure en gras. `Card` : `rounded-3xl`, plus aérée.
- `PageTitle` : icône masquée (le grand titre suffit). Barre du bas et menu latéral translucides ; rubrique active
  du menu latéral sur fond prune.

### Étape 4 (écrans en V2)

- Connexion : champs 48 px sur fond blanc, libellés nets, bouton avec flèche, carte flottante.
- Accueil : en-tête avec dégradé, « Foyer … » en micro-label, badges de rôle
  sous les avatars, carte du jour avec gros chiffre corail, mini-cartes Courses (%) et Tâches.
- Agenda, Repas, Tâches, Enfants, Famille : micro-label au-dessus du titre (`PageTitle eyebrow`).
- Repas : jour vertical (micro-label + 24 px), badge Dîner / Déjeuner. Courses : anneau épais, barre en
  10 segments, rayons en micro-labels, cases 24 px. Tâches : chiffres À faire / En cours.
- Fiche enfant : carte héros prune (avatar 72 px, âge en badge) + grille bento (anniversaire, infos clés, suivi, notes).
  Taille, poids et crèche ne sont pas enregistrés : pas affichés. Famille : rôles en badges colorés, invitation sur fond chaud.

### Retouches V2 (choix de Simon, 16 décembre 2026)

- Plus de motif de fond ni dans l'en-tête de l'accueil : fond uni sable.
- Blocs « fonds teintés » : plus de cadre blanc, de bordure ni d'ombre ; fond `--color-card-tint` (#f5efe7),
  coins `--radius-card` (14 px). Règle CSS hors `@layer` dans `globals.css`, V2 seulement.
- `EventCard` : plus de barre de couleur ; la carte prend la teinte pastel de sa catégorie (`TONE_CLASSES[tone].tint`),
  l'icône est posée sur un carré blanc translucide.
- Couleur du bandeau de l'accueil au choix dans Famille (V2) : Prune, Nuit, Océan, Forêt, Sauge, Olive, Bleu roi,
  Framboise, Aubergine, Ardoise (`lib/home-color.ts`). Elle remplace `--color-plum` (bandeau, tuile Tâches, blocs
  prune). L'orange des boutons ne change pas. Commune au foyer (`household.home_color`, migration 0011),
  modifiable par le propriétaire.
