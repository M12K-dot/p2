/** Les mots imprimés dans les scènes, en français et en anglais. Le reste du texte est à côté de la scène. */
const M = {
  toi: ["Toi", "You"], rate: ["Raté", "Missed"], juste: ["Juste", "Right"], tour: ["Tour", "Turn"],
  vogue: ["En vogue", "In demand"], sur: ["sûr", "safe"], ici: ["Ton choix", "Your pick"],
  adjuge: ["Adjugé !", "Sold!"], invendue: ["Invendue", "No bids"], pli: ["Pli fermé", "Sealed bid"], enjeu: ["Selon la difficulté", "By difficulty"],
  dette: ["Ta dette", "Your debt"], guichet: ["Rembourser", "Pay back"], passe: ["Passé !", "Across!"], libre: ["Sans dette", "Debt free"], depart: ["Départ", "Start"],
  vent: ["Vent", "Wind"], brume: ["Brume", "Fog"], partager: ["à partager", "to share"], siassez: ["si {n} réussissent", "if {n} succeed"], quai: ["À quai", "Stays in port"], part: ["Il part !", "It sails!"], hier: ["justes", "right"],
  caravane: ["Caravane", "Caravan"], demain: ["Demain", "Tomorrow"], depot: ["Dépôt", "Store"], lots: ["caisses", "crates"],
  jour: ["Le jour", "Daylight"], outils: ["Outils", "Tools"], dehors: ["Dehors !", "Out!"], corde: ["Corde", "Rope"], ardoise: ["Ardoise", "Slate"],
  taux: ["Taux", "Rate"], jusqua: ["jusqu'à", "up to"], ferme: ["Fermé", "Closed"], seul: ["Sans banque", "No bank"], prepare: ["Projet prêt", "Project ready"], tonguichet: ["Ton guichet", "Your counter"], comptes: ["Comptes justes", "Books balance"], projet: ["Ton projet", "Your project"],
  atoi: ["À toi", "Your move"], pendant: ["Pendant ce temps", "Meanwhile"], maison: ["La maison", "The house"], lanterne: ["Lanterne !", "Lantern!"],
  mesbillets: ["Tes billets", "Your notes"], table: ["La table", "The table"], vrai: ["Vrai", "True"], faux: ["Faux", "False"], achetee: ["Achetée", "Bought"], aube: ["L'aube", "Dawn"],
  verrou: ["Verrouillé", "Locked"], million: ["Le million !", "The million!"], retombe: ["Retour au verrou", "Back to the lock"],
  coffre: ["Coffre", "Safe"], pile: ["Ta pile", "Your stack"], pleine: ["Pile pleine !", "Full stack!"], depense: ["Dépensé", "Spent"],
  signer: ["Signer", "Sign"], signe: ["Signé", "Signed"], piege: ["Piège", "Trap"], sain: ["Contrat honnête", "Honest deal"], vaut: ["Vaut", "Worth"], du: ["du", "from"], au: ["au", "to"], jours: ["j", "d"], moyenne: ["moy.", "mean"],
  crue: ["Crue", "Flood"], abri: ["Ton abri", "Your shelter"], cede: ["Le pilier cède", "The pillar falls"], tient: ["Tenu", "Holds"],
  facture: ["Facture", "Bill"], prochaine: ["Ensuite", "Next"], endette: ["En dette", "In debt"], retour: ["De retour !", "Back in!"], payee: ["Payée", "Paid"], reserve: ["Réserve", "Reserve"], perdu: ["Déjà servi", "Already loaded"],
  valeur: ["Valeur", "Value"], caisse: ["En caisse", "Cash"], parts: ["parts", "shares"], dividende: ["Dividende", "Dividend"], fonde: ["Fondée", "Founded"], dans: ["dans {n}", "in {n}"], maintenant: ["ce tour", "this turn"], achat: ["Achat", "Buy"], vente: ["Vente", "Sell"],
} as const satisfies Record<string, readonly [string, string]>;
export type Mot = keyof typeof M;
export const MOTS = Object.keys(M) as Mot[];
const dans = (k: 0 | 1) => Object.fromEntries(MOTS.map((m) => [m, M[m][k]])) as Record<Mot, string>;
export const MOTS_SCENE: Readonly<Record<"fr" | "en", Record<Mot, string>>> = { fr: dans(0), en: dans(1) };
