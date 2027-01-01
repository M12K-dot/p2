import { REGLES_ACADEMIE } from "./regles-academie";
import { ETINCELLE_LABELS } from "./regles-etincelle";
import { ROYAUME_LABELS } from "./regles-royaume";

/** Noms des réglages de modes, pour l'écran d'administration. */
export const RULE_LABELS: Record<string, string> = {
  rounds: "Manches, partie complète", shortRounds: "Manches, partie courte", toughness: "Solidité par agent (plus haut : plus dur)", damage: "Force d'un coup réussi", group: "Multiplicateur du tir groupé", cover: "Abris par agent", aim: "Multiplicateur après s'être mis à l'abri", breakBonus: "Prime pour un point brisé", lastHit: "Prime du dernier tir",
  shields: "Boucliers, partie complète", shortShields: "Boucliers, partie courte", study: "Force gagnée par observation", studyMax: "Observations cumulables", shard: "Points par éclat", core: "Force du tir au cœur",
  wall: "Solidité des murs", power: "Force d'une attaque", guard: "Force d'une protection", counter: "Part du coup renvoyée", sync: "Multiplicateur de la synchro",
  push: "Poids d'une pesée", final: "Multiplicateur de la dernière pesée", weigh: "Points par pesée", convert: "Points par ralliement", camp: "Points du camp gagnant",
  success: "Points d'une mission réussie", burned: "Points d'une mission percée à jour", search: "Points par fouille", seen: "Points pour une mission devinée, ou alerte quand un gardien voit un agent", wrong: "Points perdus pour une fausse accusation",
  alert: "Alerte supportée, seul", alertPerAgent: "Alerte en plus par équipier", decoys: "Leurres", slack: "Tours en plus du chemin le plus court", clue: "Points par indice", safe: "Points par discrétion", exit: "Points pour la sortie",
  // Les Trois Épreuves
  bar: "Points pour passer la barre", whisper: "Part des points sauvée en soufflant", risk: "Multiplicateur de la dixième question", depth: "Étapes de la forêt, partie complète", shortDepth: "Étapes de la forêt, partie courte", food: "Vivres de réserve", berries: "Vivres par cueillette", nerve: "Part de réponses justes qui éloigne les bêtes",
  ease: "Avantage de l'équipe qui prend", wardens: "Force des gardiens de la tour", exchanges: "Échanges par duel, partie complète", shortExchanges: "Échanges par duel, partie courte", touch: "Touches d'une bonne réponse", edge: "Touches en plus avec le bon geste", train: "Touches en plus sur la matière travaillée", breath: "Souffles, ou touches d'avance après le repos",
  legs: "Relais, partie complète", shortLegs: "Relais, partie courte", two: "Multiplicateur, deux réponses justes en synchro", three: "Multiplicateur, trois réponses justes en synchro", par: "Montée attendue par relais", rows: "Rangées de pierres, partie complète", shortRows: "Rangées de pierres, partie courte", length: "Longueur du rempart, partie complète", shortLength: "Longueur du rempart, partie courte",
  calm: "Discrétion au départ", calmPerAgent: "Discrétion en plus par équipier", flags: "Fanions à placer", lead: "Poids de celui qui se tient sur la colline", steps: "Étapes du trajet, partie complète", shortSteps: "Étapes du trajet, partie courte", path: "Fêlure sur un sentier", slope: "Fêlure sur une pente", ford: "Fêlure dans un gué", bridge: "Fêlure sur un pont", mend: "Réparation en calant",
  scenes: "Scènes, partie complète", shortScenes: "Scènes, partie courte", sights: "Regards", pace: "Manches par scène", situations: "Situations par épreuve, partie complète", shortSituations: "Situations par épreuve, partie courte", pass: "Moyenne pour être promu", share: "Part des tours attendue pour l'audace et pour l'entraide",
};
/** Un même réglage peut porter un autre sens dans un autre univers : ses mots à lui passent avant les mots communs. */
const PAR_UNIVERS: Record<string, Record<string, string>> = {
  "academie-des-sceaux": REGLES_ACADEMIE,
  "age-de-l-etincelle": ETINCELLE_LABELS,
  selection: {
    rooms: "Salles, partie complète", shortRooms: "Salles, partie courte", turns: "Tours avant le gong", pass: "Ego d'une passe", parry: "Ego d'une parade", dare: "Ego d'une provocation",
    head: "Cibles déjà tombées en partie courte", streak: "Réussites de suite pour enflammer le ballon", armoured: "Cibles blindées", extra: "Cibles du deuxième mur pour le troisième anneau",
    goal: "Points d'un but", touch: "Points d'une passe reçue", steal: "Points d'un ballon volé", save: "Points d'un arrêt",
    legs: "Tours par duel, partie complète", shortLegs: "Tours par duel, partie courte", attack: "Points d'une attaque", support: "Points d'un soutien", combo: "Prime d'une attaque soutenue", warm: "Échauffement gagné par réussite", lead: "Élan des recruteurs en finale, par recrue",
    ego: "Ego de départ", hurt: "Ego perdu quand on rate et que l'autre réussit", back: "Ego perdu quand le piège échoue", strong: "Multiplicateur de la matière forte", uses: "Fois où une matière peut être imposée", nerve: "Cran de départ, par tour",
    share: "Part des qualifiés", press: "Pression cumulable", hold: "Points d'une place gardée", climb: "Points par marche gagnée",
    shards: "Pointes de la couronne", front: "Places en première ligne", throne: "Élan qu'un roi en garde arrête", throneBold: "Élan qu'un roi en défi arrête", elan: "Élan cumulable", reign: "Points par tour de règne", chip: "Points d'un assaut réussi",
    height: "Hauteur du puits, partie complète", shortHeight: "Hauteur du puits, partie courte", exits: "Part de ceux qui peuvent sortir", calm: "Tours avant que la cendre monte", lives: "Repêchages par personne",
    top: "Dernier palier", line: "Palier à atteindre, partie complète", shortLine: "Palier à atteindre, partie courte", hearts: "Souffles au départ", awake: "Réussites de suite pour l'éveil", bare: "Premier palier sans indice", rests: "Pauses possibles",
    matches: "Matchs, partie complète", shortMatches: "Matchs, partie courte", exchanges: "Échanges par match", guarded: "Points d'une attaque bien gardée", kept: "Points d'une garde réussie",
    shots: "Tirs par match, partie complète", shortShots: "Tirs par match, partie courte", stopped: "Buts d'un arrêt en contre-attaque",
    cycles: "Pactes, partie complète", shortCycles: "Pactes, partie courte", pot: "Pot de départ", sure: "Mise d'un jeu sûr", bold: "Mise d'un jeu osé", both: "Prime quand les deux réussissent", honour: "Prime d'honneur",
    playTurns: "Tours par journée, partie complète", shortPlayTurns: "Tours par journée, partie courte", strike: "Force d'une attaque d'équipe", lock: "Force d'une garde d'équipe", breeze: "Style d'Harmattan", block: "Style de Monolithe", tide: "Style de Marée, par tour réussi de suite", storm: "Style de Foudre",
    sales: "Ventes, partie complète", shortSales: "Ventes, partie courte", games: "Matchs après la vente, partie complète", shortGames: "Matchs après la vente, partie courte", purse: "Jetons de départ", young: "Force des deux recrues de départ",
    heats: "Tours de course, partie complète", shortHeats: "Tours de course, partie courte", fights: "Tours de match, partie complète", shortFights: "Tours de match, partie courte", elite: "Nombre de meilleurs", sweep: "Prime pour les trois couloirs d'un coup",
    each: "Tours par manche, partie complète", shortEach: "Tours par manche, partie courte", lastWorth: "Couronnes de la dernière manche", bricks: "Nombre de briques",
    maskHeart: "Force du cœur du masque", perAgent: "Force du cœur en plus par joueur (un guerrier compte pour 0,7)", homeBonus: "Poids d'une académie avec un élève face à des guerriers seuls, en %", hitBase: "Coup au cœur sans fissure", perCrack: "Coup au cœur en plus par fissure", attempts: "Essais par personne à la question", depth: "Fissures par face", chipped: "Éclat arraché à une face ouverte",
    notions: "Notions, partie complète", shortNotions: "Notions, partie courte", placed: "Points d'un tir placé", forced: "Points d'un tir forcé", regain: "Multiplicateur d'une notion reprise",
  },
  "royaume-des-regles": ROYAUME_LABELS,
  "bureau-des-ombres": {
    card: "Points par fiche épinglée", vote: "Points d'un vote juste", solved: "Points de l'affaire résolue", smoke: "Points du criminel par fiche fausse", pieces: "Pièces du dossier, partie complète", shortPieces: "Pièces du dossier, partie courte", weight: "Points par force d'une pièce plaidée", read: "Points par pièce étudiée", verdict: "Points d'un verdict gagné",
    suspects: "Suspects, partie complète", shortSuspects: "Suspects, partie courte", strike: "Points par suspect rayé", early: "Points par manche gagnée sur l'horloge", goal: "Affaires à classer ou confiance à atteindre, partie complète", shortGoal: "Affaires à classer ou confiance à atteindre, partie courte", warrants: "Mandats par affaire", tap: "Points par écoute réussie", nervous: "Questions en plus avec un témoin nerveux", part: "Points par élément juste", people: "Dépositions, partie complète", shortPeople: "Dépositions, partie courte", line: "Points par ligne ouverte",
    share: "Points par fiche ouverte à tous", tip: "Points par renseignement obtenu", reports: "Rapports, partie complète", shortReports: "Rapports, partie courte", trust: "Crédit au départ", pages: "Pages du dossier, partie complète", shortPages: "Pages du dossier, partie courte", holes: "Pages manquantes, partie complète", shortHoles: "Pages manquantes, partie courte", page: "Points par page cousue",
    proof: "Points par preuve", set: "Points par série complète", seals: "Scellés par agent", fresh: "Nouvelles preuves par manche, pour six agents", tries: "Essais permis", keyShort: "Clés, partie courte", left: "Points par clé restée fermée", key: "Points par clé ouverte", cell: "Points pour la bonne case", face: "Points pour l'infiltré reconnu", lie: "Points de l'infiltré par faux renseignement",
    start: "Confiance au départ", good: "Confiance par phrase bien classée", bad: "Confiance perdue par phrase mal classée", word: "Points par phrase bien classée", affairs: "Affaires, partie complète", shortAffairs: "Affaires, partie courte", turns: "Manches par affaire", late: "Retards qui éteignent la lampe", first: "Points du premier à trouver", whisper: "Points par indice soufflé", last: "Points si la lampe brûle encore", spare: "Manches en plus du strict nécessaire",
  },
};
/** `mode.réglage` passe d'abord, quand un univers nomme un réglage mode par mode. */
export const ruleLabel = (universe: string, key: string, mode = ""): string => PAR_UNIVERS[universe]?.[`${mode}.${key}`] ?? PAR_UNIVERS[universe]?.[key] ?? RULE_LABELS[key] ?? key;
