/** Les mots tirés dans les scènes, en français et en anglais. Le reste du texte est à côté de la scène. */
const M = {
  toi: ["Toi", "You"], deux: [" : ", ": "], rate: ["Raté", "Missed"], choix: ["Ton choix", "Your pick"], eux: ["Eux", "Them"], nous: ["Nous", "Us"],
  p0: ["Serveur", "Server"], p1: ["Libéro", "Libero"], p2: ["Passeur", "Setter"], p3: ["Central", "Middle"], p4: ["Receveur", "Receiver"], p5: ["Pointu", "Hitter"],
  f0: ["calculer", "work out"], f1: ["ranger", "sort"], f2: ["mettre en ordre", "put in order"], f3: ["régler", "adjust"], f4: ["construire", "build"], f5: ["de tout, plus dur", "anything, harder"],
  assure: ["Assurer", "Play safe"], ose: ["Oser", "Go for it"], ace: ["Ace !", "Ace!"], recu: ["Reçu", "Received"], contre: ["Contré !", "Blocked!"], passe: ["Passe", "Pass"], point: ["Point !", "Point!"],
  coeur: ["Sujet de frappe", "Best topic"], prefere: ["Préféré", "Favourite"], haute: ["Haute", "High"], tendue: ["Tendue", "Flat"], eclair: ["Éclair", "Quick"], secours: ["Ballon de secours", "Spare ball"], recuPasse: ["Passe reçue", "Pass received"], rythme: ["En rythme", "In rhythm"], rang: ["Paires", "Pairs"],
  g0: ["Réception", "Dig"], g1: ["Élan", "Run-up"], g2: ["Passe", "Set"], g3: ["Feinte", "Fake"], g4: ["Frappe", "Spike"], combi: ["Combinaison !", "Combo!"], dejaLue: ["Déjà vue", "Seen before"], echo: ["Écho", "Echo"], premier: ["1er temps", "1st beat"], deuxieme: ["2e temps", "2nd beat"], troisieme: ["3e temps", "3rd beat"],
  garde: ["Tu gardes", "You guard"], libre: ["Zone vide", "Open zone"], releve: ["Relevé !", "Saved!"], couvre: ["Ta zone", "Your zone"],
  entre: ["Il entre", "Coming on"], tempsFort: ["Temps fort", "Big ball"], changements: ["changements", "subs"], essouffle: ["Essoufflé", "Out of breath"],
  s0: ["Flottant", "Float"], s1: ["Coupé", "Slice"], s2: ["Canon", "Cannon"], arret: ["Arrêté !", "Stopped!"], tagarde: ["Ta garde", "Your guard"], traces: ["Ses services", "Their serves"],
  tacarte: ["Ta carte", "Your card"], tadevine: ["Il va jouer…", "They will play…"], repos: ["Repos", "Resting"], forte: ["Forte", "Strong"],
  attaque: ["Attaque", "Attack"], ausol: ["Au sol !", "Down!"], rattrape: ["Rattrapé !", "Rescued!"], dernier: ["Dernier instant", "Last chance"], envoye: ["Envoyé", "Sent"], plein: ["Leur camp est plein", "Their side is full"],
  hauteur: ["Hauteur", "Height"], ensemble: ["ensemble", "together"], presque: ["Il manquait {n}", "{n} short"], cadence: ["Cadence", "Rhythm"], vague: ["Vague !", "Wave!"],
  lis: ["Tu lis", "You read"], dos: ["De dos", "Back turned"], frappe: ["Frappe", "Hit"], signes: ["Ses signes", "Their signs"], muet: ["Aucun signe", "No signs"], touche: ["Touché !", "Hit!"], etaitca: ["C'était ça", "It was this"], acote: ["À côté", "Wide"], montre: ["Tu montres", "You show"],
  coach: ["Coach", "Coach"], ouvert: ["Ouvert !", "Open!"], entrouvert: ["Entrouvert", "Half open"], ferme: ["Fermé", "Shut"], mur: ["Mur !", "Wall!"], pasouvert: ["Pas ouvert", "Not open"], plusque: ["plus ouvert que {b}", "more open than {b}"], confiance: ["Confiance", "Trust"], conseil: ["Conseil", "Advice"], bonconseil: ["Bon conseil !", "Good call!"], avant: ["Avant", "Before"], gauche: ["gauche", "left"], milieu: ["milieu", "middle"], droite: ["droite", "right"],
  bloc: ["Bloc", "Block"], relance: ["Relance", "Return"], appui: ["Appui", "Support"], enjeu: ["Enjeu", "At stake"], filet: ["Au filet", "At the net"], arriere: ["À l'arrière", "Back row"], ontourne: ["On tourne !", "Rotate!"], egalite: ["Égalité", "Level"], seul: ["Sans frappe", "No spike"],
  defense: ["Défense", "Defence"], tempsmort: ["Temps mort", "Time-out"], elan: ["Élan", "Momentum"], tenu: ["Tenu !", "Held!"], dehors: ["Dehors !", "Out!"], bras: ["{n} en défense", "{n} on defence"],
  j0: ["Ligne", "Line"], j1: ["Diagonale", "Cross"], j2: ["Feinte", "Fake"], j3: ["Lob", "Lob"], lu: ["Lu", "Read"], surprise: ["Surprise !", "Surprise!"], manche: ["Manche", "Set"], carnetferme: ["Carnet fermé", "Notes closed"],
  ville: ["Ville", "City"], region: ["Région", "Region"], pays: ["Pays", "Country"], deborde: ["Débordé !", "Overrun!"], gagnee: ["Étape gagnée !", "Stage won!"], perdue: ["Étape perdue", "Stage lost"], elans: ["élans", "boosts"], champions: ["Champions !", "Champions!"], podium: ["Podium !", "Podium!"],
} as const satisfies Record<string, readonly [string, string]>;
export type Mot = keyof typeof M;
export const MOTS = Object.keys(M) as Mot[];
const dans = (k: 0 | 1) => Object.fromEntries(MOTS.map((m) => [m, M[m][k]])) as Record<Mot, string>;
export const MOTS_SCENE: Readonly<Record<"fr" | "en", Record<Mot, string>>> = { fr: dans(0), en: dans(1) };
