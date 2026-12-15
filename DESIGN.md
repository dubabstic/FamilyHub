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
| `EventCard`, `IconBadge` | `event-card.tsx` | Carte agenda/activité : badge pastel, titre, horaire, lieu, responsables |
| `ProgressRing`, `ProgressBar` | `progress.tsx` | Indicateurs doux (courses) |
| `SegmentedTabs` | `segmented-tabs.tsx` | Onglets en pilule (repas, tâches, fiche enfant) ; l'onglet vit dans l'adresse |
| `BottomNav`, `SidebarNav` | `app-nav.tsx` | Mobile : Accueil, Agenda, Repas, Courses, Plus (Tâches, Enfants, Famille). Ordinateur ≥ 1024 px : menu latéral 240 px |
| `Avatar` | `avatar.tsx` | Initiales + couleur stable par personne |
| `RoundCheck` | `round-check.tsx` | Case ronde 22 px, verte une fois cochée, mise à jour immédiate |
| `Disclosure` | `form.tsx` | Formulaires d'ajout repliés par défaut (écrans épurés) |
| Illustrations, logo | `illustrations.tsx` | SVG « flat » aux couleurs du thème (accueil, listes vides, connexion) |

Catégories → icône + couleur : `category-style.ts` (ex. médical = santé verte, activité = enfants violet).
Icônes : Lucide (`lucide-react`), seule dépendance ajoutée pour le design.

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
