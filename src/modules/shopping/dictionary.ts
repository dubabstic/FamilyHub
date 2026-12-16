/**
 * Mots courants et leur rayon, pour ranger automatiquement un article tapé à la main.
 * Singulier ou pluriel, accents et majuscules n'ont pas d'importance (voir parse.ts).
 * Un groupe de mots plus long l'emporte : « lait de coco » (épicerie) avant « lait » (frais).
 * Pour ajouter un mot : l'écrire simplement dans la bonne liste.
 */
import type { ShoppingCategory } from "./categories";

export const CATEGORY_DICTIONARY: Record<Exclude<ShoppingCategory, "autre">, readonly string[]> = {
  fruits_legumes: [
    "fruit", "légume", "pomme", "poire", "banane", "orange", "clémentine", "mandarine", "citron", "citron vert",
    "pamplemousse", "kiwi", "ananas", "mangue", "fraise", "framboise", "myrtille", "mûre", "cerise", "raisin",
    "pêche", "nectarine", "abricot", "prune", "melon", "pastèque", "figue", "grenade", "avocat", "noix de coco",
    "tomate", "tomate cerise", "concombre", "courgette", "aubergine", "poivron", "piment", "oignon", "oignon rouge",
    "échalote", "ail", "gousse d'ail", "carotte", "pomme de terre", "patate", "patate douce", "panais", "navet",
    "poireau", "céleri", "céleri-rave", "fenouil", "betterave", "radis", "salade", "laitue", "roquette", "mâche",
    "endive", "chicon", "épinard", "chou", "chou-fleur", "brocoli", "chou de bruxelles", "chou rouge", "chou vert",
    "haricot vert", "petit pois", "champignon", "asperge", "artichaut", "butternut", "potiron", "potimarron",
    "courge", "maïs doux", "gingembre", "persil", "coriandre", "basilic", "ciboulette", "menthe", "aneth",
    "thym frais", "salsifis", "topinambour", "blette", "cresson", "pousse", "germe", "rhubarbe", "grenade",
  ],
  frais: [
    "lait", "lait demi-écrémé", "lait entier", "beurre", "crème", "crème fraîche", "crème liquide", "yaourt",
    "yogourt", "skyr", "fromage blanc", "petit suisse", "fromage", "gruyère", "emmental", "comté", "mozzarella",
    "parmesan", "feta", "chèvre", "camembert", "brie", "cheddar", "raclette", "mascarpone", "ricotta", "philadelphia",
    "boursin", "râpé", "fromage râpé", "œuf", "oeuf", "margarine", "dessert", "danette", "flan", "compote fraîche",
    "pâte feuilletée", "pâte brisée", "pâte à pizza", "pâte sablée", "houmous", "tzatziki", "jus d'orange frais",
    "lardon", "knacki", "saucisse de strasbourg", "tofu", "gnocchi", "pâtes fraîches", "ravioli frais",
  ],
  boucherie_poisson: [
    "viande", "poulet", "blanc de poulet", "filet de poulet", "cuisse de poulet", "dinde", "escalope", "bœuf",
    "boeuf", "steak", "steak haché", "haché", "viande hachée", "porc", "côtelette", "rôti", "veau", "agneau",
    "canard", "lapin", "saucisse", "merguez", "chipolata", "boudin", "jambon", "jambon cru", "salami", "chorizo",
    "américain", "filet américain", "lard", "bacon", "carbonnade", "boulette", "vol-au-vent", "poisson",
    "saumon", "saumon fumé", "cabillaud", "colin", "lieu", "thon frais", "truite", "dorade", "bar", "sole",
    "crevette", "moule", "scampi", "fruits de mer", "calamar", "surimi", "cordon bleu", "nugget", "charcuterie",
  ],
  boulangerie: [
    "pain", "baguette", "pain de mie", "pain complet", "pistolet", "croissant", "pain au chocolat", "couque",
    "brioche", "cramique", "craquelin", "pain aux raisins", "tartine", "wrap", "tortilla", "pita", "pain burger",
    "pain hamburger", "pain hot dog", "biscotte", "gâteau", "tarte", "éclair", "baguette précuite",
  ],
  epicerie: [
    "pâtes", "spaghetti", "tagliatelle", "penne", "macaroni", "coquillette", "lasagne", "riz", "semoule", "couscous",
    "quinoa", "boulgour", "lentille", "lentilles corail", "pois chiche", "haricot rouge", "haricot blanc", "farine",
    "sucre", "sucre impalpable", "cassonade", "sel", "poivre", "épice", "paprika", "curry", "cumin", "cannelle",
    "muscade", "herbes de provence", "thym", "laurier", "origan", "bouillon", "cube", "huile", "huile d'olive",
    "vinaigre", "moutarde", "mayonnaise", "ketchup", "sauce", "sauce tomate", "coulis", "pesto", "sauce soja",
    "concentré de tomate", "tomate pelée", "conserve", "boîte de thon", "thon", "sardine", "maquereau", "olive",
    "cornichon", "câpre", "maïs", "lait de coco", "crème de coco", "levure", "levure chimique", "sucre vanillé",
    "chocolat", "chocolat noir", "chocolat au lait", "cacao", "pâte à tartiner", "nutella", "confiture", "miel",
    "sirop", "sirop d'érable", "spéculoos", "speculoos", "biscuit", "cookie", "gaufre", "madeleine", "céréale",
    "muesli", "flocon d'avoine", "avoine", "granola", "chips", "apéritif", "cacahuète", "noix", "noisette",
    "amande", "pistache", "noix de cajou", "fruits secs", "raisins secs", "datte", "pruneau", "compote", "purée",
    "soupe", "potage", "café", "thé", "tisane", "infusion", "capsule", "dosette", "chapelure", "fécule", "maïzena",
    "gélatine", "bonbon", "chewing-gum", "barre de céréales", "crackers", "galette de riz", "cracotte",
  ],
  surgeles: [
    "surgelé", "congelé", "glace", "crème glacée", "sorbet", "frites", "frite", "pizza", "croquette", "légumes surgelés",
    "épinards surgelés", "poisson pané", "fish stick", "bâtonnet de poisson", "magnum", "esquimau", "cornet",
    "petits pois surgelés", "frites au four", "kroket", "croquettes de pommes de terre",
  ],
  boissons: [
    "eau", "eau pétillante", "eau plate", "jus", "jus d'orange", "jus de pomme", "limonade", "soda", "coca",
    "coca-cola", "cola", "fanta", "sprite", "ice tea", "thé glacé", "sirop de grenadine", "grenadine", "bière",
    "vin", "vin rouge", "vin blanc", "rosé", "champagne", "cava", "prosecco", "cidre", "apéritif alcoolisé",
    "whisky", "rhum", "vodka", "gin", "porto", "martini", "spa", "chaudfontaine", "red bull", "smoothie",
    "lait d'amande", "lait d'avoine", "lait de soja", "boisson végétale",
  ],
  bebe: [
    "couche", "lange", "lingette bébé", "lait bébé", "lait infantile", "lait de croissance", "lait 1er âge",
    "lait 2e âge", "petit pot", "pot bébé", "compote bébé", "céréales bébé", "biberon", "tétine", "sucette",
    "liniment", "crème pour le change", "pampers", "babybio", "gourde", "gourde de compote", "bavoir",
    "sérum physiologique", "dosette sérum phy",
  ],
  hygiene: [
    "essuie-tout", "essuie tout", "papier toilette", "papier wc", "pq", "mouchoir", "kleenex", "coton",
    "coton-tige", "disque démaquillant", "shampoing", "shampooing", "après-shampoing", "gel douche", "savon",
    "savon liquide", "dentifrice", "brosse à dents", "fil dentaire", "bain de bouche", "déodorant", "déo",
    "rasoir", "mousse à raser", "lame de rasoir", "crème hydratante", "crème solaire", "lait corporel",
    "serviette hygiénique", "tampon", "protège-slip", "lingette", "pansement", "désinfectant", "paracétamol",
    "dafalgan", "médicament", "thermomètre", "vernis", "maquillage", "mascara", "gel", "laque", "peigne",
  ],
  maison: [
    "lessive", "adoucissant", "liquide vaisselle", "produit vaisselle", "tablette lave-vaisselle", "pastille",
    "sel lave-vaisselle", "liquide de rinçage", "éponge", "sac poubelle", "sacs poubelle", "javel", "eau de javel",
    "nettoyant", "produit multi-usage", "dégraissant", "anticalcaire", "vinaigre blanc", "bicarbonate",
    "papier aluminium", "aluminium", "papier alu", "film alimentaire", "papier cuisson", "sac congélation",
    "pile", "ampoule", "bougie", "allumette", "briquet", "serpillière", "torchon", "gant de ménage",
    "désodorisant", "nourriture chat", "croquettes chat", "croquettes chien", "litière", "pâtée",
    "sac de congélation", "boîte de conservation", "spray", "wc net", "pastille wc", "détachant",
  ],
};
