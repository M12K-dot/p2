/**
 * La Loi des Barrières : listes et noms de code. Sans moteur, le navigateur peut les charger.
 * La partie rapide et la campagne lisent les mêmes.
 */
export const COLONIES = ["marche", "racines", "port", "gare", "toits", "cratere", "salines", "observatoire", "jardin", "forge"] as const;
export type Colonie = (typeof COLONIES)[number];
/** Un profil par participant : un avantage net, et une façon de jouer. */
export const PROFILS = ["gardien", "chasseur", "eclaireur", "negociateur", "batisseur", "erudit"] as const;
export type Profil = (typeof PROFILS)[number];
/** Les neuf affrontements, puis ce qui n'en est pas un. */
export const AFFRONTEMENTS = ["duel", "equipe", "embuscade", "territoire", "capture", "defense", "survie", "mosaique", "conditions"] as const;
export type Affrontement = (typeof AFFRONTEMENTS)[number];
export type Acte = Affrontement | "mission" | "aller";
/** Ceux qui visent quelqu'un. */
export const VISE: readonly Acte[] = ["duel", "equipe"];
/** Ce qu'on ne fait qu'en campagne. */
export const MISSIONS = ["chantier", "enquete", "sauvetage"] as const;
export type Mission = (typeof MISSIONS)[number];
/** Toutes les épreuves d'une campagne. */
export const EPREUVES = ["mission", ...AFFRONTEMENTS, "aller", ...MISSIONS, "evasion", "roi"] as const;
export type Epreuve = (typeof EPREUVES)[number];
/** Ce que deux joueurs peuvent se proposer, sans messagerie. */
export const ACCORDS = ["alliance", "treve", "partage"] as const;
export type Accord = (typeof ACCORDS)[number];
/** Les façons d'ouvrir une campagne. */
export const FORMATS = ["AMIS", "CLASSE", "INTERCLASSES", "ETABLISSEMENTS", "OUVERTE"] as const;
export type Format = (typeof FORMATS)[number];
export const HANDICAPS = ["sans-indice", "plus-dur", "les-deux"] as const;
export type Handicap = (typeof HANDICAPS)[number];
/** Les modèles de règles qu'un joueur peut proposer. Jamais de texte libre. */
export const LOIS = ["transfert", "passage", "pacte", "registre", "mission", "seuil", "epreuves", "treve", "prime", "victoire"] as const;
export type Loi = (typeof LOIS)[number];
export const VICTOIRES = ["territoires", "alliance", "savoir"] as const;
export type Victoire = (typeof VICTOIRES)[number];
export const EVENEMENTS = ["eclipse", "maree", "chasse", "calme", "offrande"] as const;
export type Evenement = (typeof EVENEMENTS)[number];
/** Objectifs personnels : connus du seul joueur. */
export const OBJECTIFS = ["voyageur", "touche-a-tout", "fidele", "invaincu", "legislateur", "polymathe"] as const;
export type Objectif = (typeof OBJECTIFS)[number];
export const TITRES = ["premier-pas", "maitre-de-colonie", "plume-de-la-loi", "bras-droit", "insaisissable", "vainqueur-du-roi"] as const;
export type Titre = (typeof TITRES)[number];
