import type { EventType } from "./schema";

/**
 * Devine la catégorie d'un événement à partir de son titre (comme le rayon des courses).
 * Simple liste de mots, en français de Belgique ; la personne peut toujours corriger.
 * Renvoie null si rien ne correspond (on garde alors le choix en cours).
 */
const WORDS: [EventType, string[]][] = [
  [
    "medical",
    [
      "medecin", "docteur", "dr", "pediatre", "dentiste", "orthodontiste", "vaccin", "vaccination", "kine",
      "kinesitherapeute", "osteo", "osteopathe", "ophtalmo", "orl", "dermato", "gyneco", "sage-femme",
      "logopede", "logo", "orthophoniste", "psy", "psychologue", "hopital", "urgences", "clinique", "consultation",
      "one", "prise de sang", "analyse", "radio", "echographie", "pharmacie", "allergologue", "rdv medical",
    ],
  ],
  [
    "activity",
    [
      "piscine", "bebe nageur", "bebes nageurs", "natation", "eveil", "psychomotricite", "psychomot", "creche",
      "gardienne", "accueillante", "ecole", "maternelle", "plaine", "plaine de jeux", "parc", "bibliotheque",
      "ludotheque", "musique", "eveil musical", "danse", "gym", "gymnastique", "judo", "football", "foot",
      "stage", "atelier", "zoo", "ferme", "spectacle enfants", "marionnettes", "bricolage", "baby gym",
    ],
  ],
  [
    "family",
    [
      "anniversaire", "anniv", "mamie", "papy", "mamy", "papi", "bonne-maman", "bon-papa", "grand-mere",
      "grand-pere", "grands-parents", "famille", "cousin", "cousine", "oncle", "tante", "parrain", "marraine",
      "bapteme", "communion", "mariage", "noel", "nouvel an", "paques", "saint-nicolas", "pique-nique",
      "vacances", "repas de famille", "fete des meres", "fete des peres",
    ],
  ],
  [
    "outing",
    [
      "resto", "restaurant", "brasserie", "diner a deux", "souper", "apero", "afterwork", "verre", "bar", "cafe",
      "cine", "cinema", "concert", "theatre", "spectacle", "soiree", "fete", "date", "sortie", "brunch", "match",
      "festival", "expo", "exposition", "musee", "week-end", "weekend", "escapade", "copains", "copines", "amis",
      "amoureux", "en amoureux", "romantique", "en couple", "tete-a-tete", "babysitter", "baby-sitter",
    ],
  ],
  [
    "personal",
    [
      "coiffeur", "coiffeuse", "barbier", "esthetique", "manucure", "sport", "salle", "fitness", "yoga", "pilates",
      "course a pied", "running", "travail", "boulot", "reunion", "formation", "banque", "notaire", "assurance",
      "garage", "controle technique", "commune", "administration", "impots", "mutuelle", "rendez-vous perso",
    ],
  ],
];

function normalize(text: string) {
  return ` ${text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9-]+/g, " ")
    .trim()} `;
}

/** Premier groupe qui correspond : médical, puis enfants, puis famille (« souper chez mamie »), puis sorties. */
export function guessEventType(title: string): EventType | null {
  const text = normalize(title);
  if (text.trim().length < 2) return null;
  for (const [type, words] of WORDS) {
    if (words.some((word) => text.includes(` ${word} `))) return type;
  }
  return null;
}
