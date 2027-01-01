/** Les mots écrits dans les scènes, en français et en anglais. Le reste du texte est à côté de la scène. */
const M = {
  toi: ["Toi", "You"], rate: ["Raté", "Missed"], reste: ["Elles sont restées", "These stayed"], laquelle: ["Qui s'est envolé ?", "Which one flew off?"],
  cartes: ["{n} cartes", "{n} cards"], points: ["{n} pts", "{n} pts"], envolee: ["Envolée !", "It flew!"], ouvertes: ["{n} ouvertes", "{n} open"], bref: ["Bref", "Brief"], moyen: ["Moyen", "Medium"], long: ["Long", "Long"], fini: ["Tout est ouvert !", "All open!"],
  lanternes: ["{n} sur {t} lanternes", "{n} of {t} lanterns"], allume: ["Allumée !", "Lit!"], toutes: ["Tout brille !", "All lit!"], garde: ["Ta garde", "Your guard"], prise: ["Prise !", "Got it!"], tard: ["Trop tard", "Too late"],
  paires: ["Paires", "Pairs"], familles: ["Familles", "Families"], parfil: ["{n} par fil", "{n} per thread"], toile: ["Toile entière !", "Full web!"], presque: ["Presque", "Almost"], oser: ["Cueillir {n}", "Pick {n}"], piege: ["Un piège s'y cache", "A trap is hiding"], pieges: ["Deux pièges s'y cachent", "Two traps are hiding"],
  mur: ["Frise {n}", "Frieze {n}"], finie: ["Frise finie !", "Frieze done!"], secteur: ["Ton coin", "Your corner"], lampes: ["{n} sur {t} lampes", "{n} of {t} lamps"], plein: ["Tout le plateau !", "The whole board!"], lectures: ["{n} lectures", "{n} readings"], lecture: ["1 lecture", "1 reading"], envers: ["À l'envers", "Backwards"],
  pile: ["{n} cartes à ranger", "{n} cards to sort"], sommet: ["Au sommet !", "At the top!"], vif: ["Le plus vif", "Fastest"], tesetendards: ["Ton camp", "Your side"], lesleurs: ["En face", "Their side"], tombe: ["L'étendard tombe !", "The banner falls!"], sue: ["Carte sue !", "Card learned!"],
  retourne: ["Retourne un dos", "Turn one over"], double: ["Double", "Double"], miroir: ["Miroir", "Mirror"], brume: ["Brume", "Mist"], foule: ["Foule", "Crowd"], etoile: ["Étoile", "Star"], eclaircie: ["Éclaircie", "Clearing"], cadeau: ["Cadeau", "Gift"],
  grande: ["Grande table", "Main table"], repeches: ["Table des repêchés", "Second-chance table"], qualifies: ["Qualifiés !", "Through!"], retour: ["De retour !", "Back in!"], regardbref: ["Regard bref", "Brief look"], regardlong: ["Regard long", "Long look"], manche: ["{n} cartes", "{n} cards"],
  champion: ["Champion", "Champion"], coupvif: ["Coup vif", "Quick move"], coupfort: ["Coup fort", "Strong move"], theme: ["Prochain thème", "Next theme"], couronne: ["Nouveau champion !", "New champion!"], tient: ["La couronne tient", "The crown holds"],
  natte: ["Natte {n}", "Mat {n}"], vide: ["Natte vide", "Empty mat"], restent: ["{n} cartes restent", "{n} cards left"], rafle: ["+{n}", "+{n}"], anous: ["Nous {n}", "Us {n}"], aeux: ["Eux {n}", "Them {n}"],
} as const satisfies Record<string, readonly [string, string]>;
export type Mot = keyof typeof M;
export const MOTS = Object.keys(M) as Mot[];
const dans = (k: 0 | 1) => Object.fromEntries(MOTS.map((m) => [m, M[m][k]])) as Record<Mot, string>;
export const MOTS_SCENE: Readonly<Record<"fr" | "en", Record<Mot, string>>> = { fr: dans(0), en: dans(1) };
/** Remplit {n} et {t}. */
export const mis = (s: string, n: number, t = 0) => s.replace("{n}", String(n)).replace("{t}", String(t)).replace(/^1 pts/, "1 pt");
