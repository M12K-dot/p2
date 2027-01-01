/** Textes des Cent Cartes. Même règle que messages.ts : l'anglais fournit les mêmes clés. Fiches et phrases de récit : fichiers voisins. */
import { typographie } from "./typographie";
import { faitsEn, faitsFr } from "./cent-cartes-faits";
import { medaillonsEn, medaillonsFr, modesEn, modesFr, variantesEn, variantesFr } from "./cent-cartes-modes";

const s = (n: number, one = "", many = "s") => (n > 1 ? many : one);
const pl = (n: number, one = "", many = "s") => (n === 1 ? one : many);
type L = readonly string[];
type M = Record<string, string>;

export const cartesFr = typographie({
  nom: "Les Cent Cartes", colon: " : ", devise: "Regarde, retiens, touche. Chaque carte est un morceau de tes leçons.", modes: modesFr, variantes: variantesFr, medaillons: medaillonsFr, faits: faitsFr,
  retenue: "Aucun élève n'a réussi cette fois : la salle n'avance pas.",
  rangs: ["Perle d'argile", "Perle de bois", "Perle d'ocre", "Perle de cobalt", "Perle de corail", "Perle d'or", "Grande Parure"] as L,
  hall: {
    bonjour: (n: string) => `Bonjour, ${n}.`, choisis: "À quoi joue-t-on ?", retour: "Tous les univers", encours: "Parties en cours", reprendre: "Reprendre", attendent: "On t'attend", classe: (c: string) => `Partie de ${c}`, niveau: (n: number) => `${n} joueur${s(n)} déjà là`, entrer: "Entrer", joue: (n: number, w: number) => (n ? `${n} partie${s(n)}, ${w} gagnée${s(w)}` : "Jamais joué"), parure: "Ta parure", histoire: "Revoir l'histoire", code: "Un code ?", codeNom: "Code de la partie",
    salles: { regards: ["La salle des regards", "Voir une fois, retenir longtemps."], reflexes: ["La salle des réflexes", "Lire vite, toucher juste."], tissage: ["L'atelier des fils", "Relier, trier, se méfier."], natte: ["La grande natte", "Se mesurer, seul ou en camp."] } as Record<string, readonly [string, string]>,
  },
  histoire: [
    { t: "La Case aux Perles", x: "Sur la colline, une case couverte de perles garde cent cartes. Sur chacune, un morceau de ce que tu apprends." },
    { t: "Tala", x: "Tala le touraco les lit à voix haute. Un jour, un grand vent les a mélangées. Toutes." },
    { t: "Les joueurs", x: "Depuis, on vient les remettre à leur place. On regarde, on écoute, on touche la bonne. Parfois vite, parfois longtemps." },
    { t: "Ta place", x: "Chaque bonne réponse ajoute une perle à ta parure. Une carte ratée n'enlève rien à personne." },
  ] as readonly { t: string; x: string }[],
  passer: "Passer", suite: "Suite",
  son: { titre: "Son", bruits: "Bruits", musique: "Musique", demande: "Avec ou sans le son ?", avec: "Avec le son", sans: "Sans le son" },
  parure: { titre: "Ta parure", points: (n: number) => `${n} perle${s(n)}`, prochain: (n: number, r: string) => `Encore ${n} perle${s(n)}, et tu passes « ${r} »`, sommet: "C'est le plus haut rang. Tala te garde sa plus belle plume.", comment: "Tu gagnes des perles avec chaque réponse donnée, chaque réponse juste, les victoires et les parties à plusieurs. On ne t'en enlève jamais.", medaillons: "Médaillons", aucun: "Un médaillon par mode gagné. Le premier t'attend.", etoiles: (n: number) => `${n} perle${s(n)} sur 3` },
  prep: {
    titre: "Ouvrir une partie", regles: "Comment ça se joue", gagne: "Gagné", perdu: "Perdu", rate: "Une réponse ratée ne lance rien et ne prend rien à personne, pas même à toi.", camp: "Ici, les guerriers de l'arène n'aident la salle que si un élève réussit dans la manche.",
    qui: "Avec qui ?", seul: "Seul", seulAide: "Tu peux t'arrêter et reprendre plus tard.", niveau: "Avec ma classe de niveau", niveauAide: (l: string) => `Le premier élève de ${l} qui passe te rejoint. Départ dans 40 secondes.`, code: "Avec un code", codeAide: "Tu donnes le code à tes camarades.", places: "Des guerriers de l'arène prennent les places libres.",
    matieres: "Matières", toutes: "Toutes", chapitres: (n: number) => (n ? `${n} chapitre${s(n)} choisi${s(n)}` : "Tous les chapitres"), choisirChapitres: "Choisir des chapitres", variante: "Variante", difficulte: "Difficulté", niveaux: ["Facile", "Moyenne", "Difficile"] as L, duree: "Durée", courte: "Courte", longue: "Complète", horloge: "Temps par manche", horloges: { 0: "Sans limite", 90: "1 min 30", 150: "2 min 30", 240: "4 min" } as Record<number, string>, calme: "Partie posée", calmeAide: "Plus de temps pour regarder, et la vitesse ne compte pas.", plus: "Réglages", ouvrir: "Ouvrir la partie", chercher: "Chercher des joueurs", creer: "Créer le code", bientot: "Ouverture", aucuneQuestion: "Ta classe n'a pas encore de cartes pour jouer ici.",
  },
  salle: { titre: "Avant la première lecture", code: "Code à donner", copier: "Copier", copie: "Copié", attend: "La personne qui a ouvert la partie donne le départ.", prof: "Ton enseignant donne le départ.", dans: "Départ dans", partir: "Commencer", present: (n: number) => `${n} joueur${s(n)} présent${s(n)}`, quitter: "Quitter", toi: "Toi" },
  compte: ["Silence", "3", "2", "1", "Lis !"] as L,
  jeu: {
    manche: (a: number, b: number) => `Manche ${a} sur ${b}`, temps: "Temps", valider: "Valider", ok: "Juste", moitie: "En partie juste", ko: "Raté", voir: "Voir la manche", continuer: "Continuer", attends: "C'est fait. On attend les autres.", prets: (a: number, b: number) => `${a} sur ${b} prêts`, sorti: "Tu as déjà fini. Regarde les autres.", regarde: "Tu regardes la partie.", scene: "Tu peux aussi toucher la scène.",
    recit: "Ce qui s'est passé", calme: "Une manche tranquille.", quitter: "Quitter la partie", quitterSeul: "Ta partie reste ouverte : tu peux la reprendre plus tard.", quitterSur: "Un guerrier de l'arène prendra ta place.", rester: "Rester", pause: "Mettre en pause", ouiQuitter: "Oui, quitter", perdu: "Connexion perdue. On réessaie.", annulee: "Cette partie n'a pas commencé.", annuleeNote: "Il n'y avait plus personne, ou pas assez de cartes pour ce mode dans votre classe.", repris: "Pendant ton absence, un guerrier a joué pour toi. Te revoilà aux commandes.", presse: "Quand le temps est écoulé, la manche se joue sans attendre.", large: "Tes chapitres n'ont pas assez de cartes pour ce mode : on en a pris d'autres, au programme de ta classe.", posee: "Partie posée",
    signes: "Faire un signe", signe: ["Bien joué", "Belle mémoire", "Je prends ce côté", "On se répartit", "Attention au piège", "Merci"] as L, retour: "Retour à la Case",
  },
  defi: {
    regarde: "Regarde bien", secondes: (n: number) => `${n} s`, tiens: "Les cartes se cachent ensuite.", envolee: "Quelle carte s'est envolée ? Touche ce qui allait avec elle.", envolees: "Quelles cartes se sont envolées ? Touche ce qui allait avec elles.", touche: "Touche la carte qui va avec", lecture: (a: number, b: number) => `${a} sur ${b}`, tout: "Tout est choisi. Valide, ou change une carte.",
    ecoute: (n: number) => (n > 1 ? `Tala lit ${n} fois. Touche les cartes dans le même ordre.` : "Tala lit. Touche la carte qui va avec."), envers: (n: number) => `Tala lit ${n} fois. Touche les cartes à l'envers : la dernière d'abord.`, reecouter: "Écouter", texte: "Afficher le texte", sansVoix: "Pas de voix sur cet appareil : voici le texte.",
    relier: "Touche une carte, puis ce qui va avec.", tete: (x: string) => `Avec quoi va « ${x} » ?`, cueille: (n: number) => `Cueille ${n} cartes qui disent vrai.`, piege: "Une carte ment. Laisse-la.", range: "Touche les cartes dans le bon ordre.", trous: "Touche les cartes qui manquent, dans l'ordre des trous.", signal: "Touche la carte seulement si", oui: "Toucher", non: "Laisser passer", carte: (a: number, b: number) => `Carte ${a} sur ${b}`,
    valider: "Valider", effacer: "Effacer", revoir: "Revoir les cartes", revoirAide: "Une fois. La manche rapporte alors la moitié.", liste: "Les cartes en liste", cachee: (n: number) => `Carte ${n}, face cachée`, vide: (n: number) => `Trou ${n}`, resteront: "Cartes restées", tetes: "À relier avec", envoi: "Envoi",
    effets: { double: ["Double", "Cette carte compte double."], miroir: ["Miroir", "Tout est à l'envers : on lit la carte, tu touches sa lecture."], brume: ["Brume", "Regarde vite, puis retrouve la carte cachée."], foule: ["Foule", "Plus de cartes que d'habitude."], etoile: ["Étoile", "Deux lectures, et chacune rapporte."], eclaircie: ["Éclaircie", "Trois cartes seulement."], cadeau: ["Cadeau", "Si tu réussis, le dernier de la salle reçoit aussi quelque chose."], echo: ["Écho", "De la dernière lecture à la première."] } as Record<string, readonly [string, string]>,
  },
  c: {
    plateau: "Quel plateau ?", plateaux: ["Petit plateau", "Plateau moyen", "Grand plateau"] as L, cartes: (n: number) => `${n} carte${s(n)}`, pts: (n: number) => `+${n}`, deux: "Deux cartes vont s'envoler.",
    regard: "Combien de temps veux-tu regarder ?", regards: ["Bref", "Moyen", "Long"] as L, sable: (n: number) => `Il te reste ${n} s de sable.`, sec: "Plus assez de sable",
    lanterne: "Quelle condition ?", passent: (n: number) => `${n} cartes vont passer.`,
    garde: "Quelle bande gardes-tu ?", bandes: ["Bande du haut", "Bande du milieu", "Bande du bas"] as L, avance: (n: number) => `Si la carte y est, tu as ${n} s d'avance.`, gardeCalme: "Partie posée : la vitesse ne compte pas. Regarde bien les cartes de la table.", table: "Les cartes de la table",
    relie: "Quelle table ?", paires: "Des paires", familles: "Des familles", parFil: (n: number, t: number) => `${n} par fil juste, ${t} de plus pour une toile entière`,
    ose: "Combien en cueilles-tu ?", oser: (n: number) => `${n} cartes`, surN: (n: number, p: number) => `Sur ${n} cartes, ${p > 1 ? `${p} mentent` : "une ment"}.`,
    frise: "Quelle frise ?", friseN: (n: number) => `Frise ${n}`, trous: (n: number) => `${n} carte${s(n)} à poser`, finie: "Finie", seule: "Toute la salle travaille sur cette frise.",
    coin: "Quel coin prends-tu ?", coinN: (n: number) => `Coin ${n}`, coinTourne: "Ton coin, cette fois", besoin: (n: number) => `Il faut ${n} réussite${s(n)} pour allumer un coin.`, pris: (l: string) => `Avec ${l}`, lampes: (a: number, b: number) => `${a} lampes sur ${b}`,
    lectures: "Combien de lectures d'affilée ?", lecture: (n: number) => `${n} lecture${s(n)}`, chacune: (n: number) => `${n} point${s(n)} par carte reconnue`,
    pile: "Quelle pile ?", ranger: (n: number) => `${n} cartes à ranger`, vif: (n: number) => `Le plus rapide monte de ${n} marche${s(n)} de plus.`,
    arme: "Quelle carte joues-tu ?", cible: "Quel étendard vises-tu ?", force: (n: number) => `Force ${n}`, sue: (n: number) => (n ? `Réussie ${n} fois` : "À apprendre"), etendard: (n: number) => `Étendard ${n}`, tissu: (n: number, m: number) => `${n} sur ${m}`, tombe: "Tombé",
    dos: "Quel dos retournes-tu ?", dosN: ["Le dos bleu", "Le dos vert", "Le dos rouge"] as L, avant: (l: string) => `La dernière fois : ${l}.`, secret: "Personne ne sait ce qu'il cache.",
    coupOeil: "Quel regard ?", bref: "Regard bref", long: "Regard long", brefAide: "Deux fois moins de temps, plus de points.", longAide: "Le temps qu'il faut.", plateauN: (n: number) => `Ce plateau a ${n} cartes.`, grande: "Tu es à la grande table.", repeches: "Tu es à la table des repêchés.",
    coup: "Quel coup ?", vifC: "Coup vif", fort: "Coup fort", vifAide: "Une lecture. La garde baisse de 1.", fortAide: "Deux lectures. La garde baisse de 2.", theme: "Quel sera le prochain thème ?", themeNow: (x: string) => `Thème de cette manche : ${x}.`, porte: (n: string) => `${n} porte la couronne.`, toiRoi: "Tu portes la couronne. Réponds juste pour la garder solide.",
    natte: "À quelle natte ?", natteN: (n: number) => `Natte ${n}`, restent: (n: number) => `${n} carte${s(n)}`, vide: "Vide", camps: (a: number, b: number) => `Nous ${a}, eux ${b}`, lues: (n: number) => `${n} lecture${s(n)} par natte à chaque manche.`,
  },
  camps: { ici: "de ton camp", face: "d'en face", rouge: "du camp rouge", bleu: "du camp bleu", nous: "Elle est à ton camp.", eux: "Elle est au camp d'en face.", aRouge: "Elle est au camp rouge.", aBleu: "Elle est au camp bleu.", egal: "Les deux camps y sont à égalité." },
  hud: { pts: (n: number) => `${n} point${s(n)}`, ouvertes: (a: number, b: number) => `${a} ouverte${s(a)} sur ${b}`, lanternes: (a: number, b: number) => `${a} lanterne${s(a)} sur ${b}`, duel: (a: number, b: number) => `${a} à ${b}`, lampes: (a: number, b: number) => `${a} lampe${s(a)} sur ${b}`, marche: (a: number, b: number) => `marche ${a} sur ${b}`, frises: (a: number) => `${a} frise${s(a)} finie${s(a)}`, etendards: (a: number, b: number) => `étendards debout : ${a} à ${b}`, grande: "grande table", repeches: "table des repêchés", couronne: "tu portes la couronne", nattes: (a: number, b: number) => `nous ${a}, eux ${b}` },
  fin: {
    gagne: "Bien joué !", perdu: "Partie finie", raisons: { total: "La dernière carte est lue, on compte.", plateau: "Un plateau s'est ouvert en entier.", sable: "Le sable a fini de couler.", phares: "La case brille de toutes ses lanternes.", nuit: "La nuit tombe sur les lanternes.", duel: "Le duel est terminé.", frises: "Les trois frises sont finies.", "frises-perdues": "Il restait des trous dans les frises.", memoire: "La salle s'est souvenue de tout.", "memoire-perdue": "Il manquait des lampes.", sommet: "Le sommet est atteint.", escalier: "L'escalier se referme.", etendards: "Trois étendards sont tombés.", egalite: "Égalité : personne ne l'emporte, tout le monde a joué.", debout: "On compte les étendards encore debout.", finale: "Le grand plateau est rangé.", couronne: "La couronne se repose.", karuta: "La dernière natte est pliée." } as M,
    perles: (n: number) => `+${n} perle${s(n)}`, xp: (n: number) => `+${n} XP`, rang: (r: string) => `Nouveau rang : ${r}`, perduNote: "Tes bonnes réponses comptent quand même : ta parure s'allonge, elle ne raccourcit jamais.", encore: "Rejouer", autre: "Un autre mode", revoir: "À revoir", justes: (a: number, b: number) => `${a} juste${s(a)} sur ${b}`, lecon: "Voir la leçon", classement: "Autour de la natte", points: "points", pause: "Tu joues depuis un bon moment. Fais une pause : la mémoire travaille aussi quand tu te reposes.",
  },
});
export type CartesTexte = typeof cartesFr;
export const cartesEn: CartesTexte = {
  nom: "The Hundred Cards", colon: ": ", devise: "Look, remember, touch. Every card is a piece of your lessons.", modes: modesEn, variantes: variantesEn, medaillons: medaillonsEn, faits: faitsEn,
  retenue: "No student got it right this time: the room doesn't move forward.",
  rangs: ["Clay bead", "Wooden bead", "Ochre bead", "Cobalt bead", "Coral bead", "Golden bead", "Great Regalia"],
  hall: {
    bonjour: (n) => `Hello, ${n}.`, choisis: "What shall we play?", retour: "All universes", encours: "Games in progress", reprendre: "Resume", attendent: "They're waiting for you", classe: (c) => `${c}'s game`, niveau: (n) => `${n} player${pl(n)} already here`, entrer: "Join", joue: (n, w) => (n ? `${n} game${pl(n)}, ${w} won` : "Never played"), parure: "Your beadwork", histoire: "Watch the story again", code: "Got a code?", codeNom: "Game code",
    salles: { regards: ["The room of glances", "See it once, keep it long."], reflexes: ["The room of reflexes", "Read fast, touch right."], tissage: ["The thread workshop", "Link, sort, stay wary."], natte: ["The great mat", "Measure up, alone or as a side."] },
  },
  histoire: [
    { t: "The House of Beads", x: "On the hill, a house covered in beads keeps a hundred cards. On each one, a piece of what you learn." },
    { t: "Tala", x: "Tala the turaco reads them aloud. One day a great wind mixed them up. All of them." },
    { t: "The players", x: "Ever since, people come to put them back in place. They look, they listen, they touch the right one. Sometimes fast, sometimes slowly." },
    { t: "Your place", x: "Every right answer adds a bead to your beadwork. A missed card takes nothing from anyone." },
  ],
  passer: "Skip", suite: "Next",
  son: { titre: "Sound", bruits: "Sound effects", musique: "Music", demande: "With or without sound?", avec: "With sound", sans: "Without sound" },
  parure: { titre: "Your beadwork", points: (n) => `${n} bead${pl(n)}`, prochain: (n, r) => `${n} more bead${pl(n)} and you reach “${r}”`, sommet: "This is the highest rank. Tala keeps the finest feather for you.", comment: "You earn beads with every answer you give, every right answer, wins and games with others. They are never taken away.", medaillons: "Medallions", aucun: "One medallion for each mode you win. The first is waiting.", etoiles: (n) => `${n} bead${pl(n)} out of 3` },
  prep: {
    titre: "Open a game", regles: "How to play", gagne: "You win", perdu: "You lose", rate: "A missed answer starts nothing and takes nothing from anyone, not even you.", camp: "Here, the arena's fighters only help the room if a student gets it right in that round.",
    qui: "Who with?", seul: "On my own", seulAide: "You can stop and pick it up later.", niveau: "With my level", niveauAide: (l) => `The first ${l} student to come by joins you. Starts in 40 seconds.`, code: "With a code", codeAide: "You give the code to your classmates.", places: "Arena fighters take the empty seats.",
    matieres: "Subjects", toutes: "All", chapitres: (n) => (n ? `${n} chapter${pl(n)} chosen` : "All chapters"), choisirChapitres: "Choose chapters", variante: "Variant", difficulte: "Difficulty", niveaux: ["Easy", "Medium", "Hard"], duree: "Length", courte: "Short", longue: "Full", horloge: "Time per round", horloges: { 0: "No limit", 90: "1 min 30", 150: "2 min 30", 240: "4 min" }, calme: "Calm game", calmeAide: "More time to look, and speed doesn't count.", plus: "Settings", ouvrir: "Open the game", chercher: "Find players", creer: "Create the code", bientot: "Opening", aucuneQuestion: "Your class has no cards to play here yet.",
  },
  salle: { titre: "Before the first reading", code: "Code to share", copier: "Copy", copie: "Copied", attend: "Whoever opened the game gives the start.", prof: "Your teacher gives the start.", dans: "Starts in", partir: "Begin", present: (n) => `${n} player${pl(n)} here`, quitter: "Leave", toi: "You" },
  compte: ["Quiet", "3", "2", "1", "Read!"],
  jeu: {
    manche: (a, b) => `Round ${a} of ${b}`, temps: "Time", valider: "Confirm", ok: "Right", moitie: "Partly right", ko: "Missed", voir: "See the round", continuer: "Continue", attends: "Done. Waiting for the others.", prets: (a, b) => `${a} of ${b} ready`, sorti: "You have already finished. Watch the others.", regarde: "You are watching the game.", scene: "You can also touch the scene.",
    recit: "What happened", calme: "A quiet round.", quitter: "Leave the game", quitterSeul: "Your game stays open: you can pick it up later.", quitterSur: "An arena fighter will take your seat.", rester: "Stay", pause: "Pause", ouiQuitter: "Yes, leave", perdu: "Connection lost. Trying again.", annulee: "This game didn't start.", annuleeNote: "Everyone had left, or your class didn't have enough cards for this mode.", repris: "While you were away, a fighter played for you. You are back in charge.", presse: "When time runs out, the round plays without waiting.", large: "Your chapters don't have enough cards for this mode, so others were added from your class's programme.", posee: "Calm game",
    signes: "Send a signal", signe: ["Well played", "Great memory", "I'll take this side", "Let's spread out", "Watch the trap", "Thank you"], retour: "Back to the House",
  },
  defi: {
    regarde: "Look closely", secondes: (n) => `${n} s`, tiens: "The cards hide after that.", envolee: "Which card flew off? Touch what went with it.", envolees: "Which cards flew off? Touch what went with them.", touche: "Touch the card that goes with", lecture: (a, b) => `${a} of ${b}`, tout: "All chosen. Confirm, or change a card.",
    ecoute: (n) => (n > 1 ? `Tala reads ${n} times. Touch the cards in the same order.` : "Tala reads. Touch the card that goes with it."), envers: (n) => `Tala reads ${n} times. Touch the cards backwards: the last one first.`, reecouter: "Listen", texte: "Show the text", sansVoix: "No voice on this device: here is the text.",
    relier: "Touch a card, then what it goes with.", tete: (x) => `What does “${x}” go with?`, cueille: (n) => `Pick ${n} cards that tell the truth.`, piege: "One card lies. Leave it.", range: "Touch the cards in the right order.", trous: "Touch the missing cards, in the order of the gaps.", signal: "Touch the card only if", oui: "Touch", non: "Let it pass", carte: (a, b) => `Card ${a} of ${b}`,
    valider: "Confirm", effacer: "Clear", revoir: "See the cards again", revoirAide: "Once. The round then earns half.", liste: "The cards as a list", cachee: (n) => `Card ${n}, face down`, vide: (n) => `Gap ${n}`, resteront: "Cards that stayed", tetes: "To link with", envoi: "Sending",
    effets: { double: ["Double", "This card counts twice."], miroir: ["Mirror", "Everything is reversed: the card is read, you touch its reading."], brume: ["Mist", "Look fast, then find the hidden card."], foule: ["Crowd", "More cards than usual."], etoile: ["Star", "Two readings, and each one earns."], eclaircie: ["Clearing", "Only three cards."], cadeau: ["Gift", "If you get it right, the last player in the room gets something too."], echo: ["Echo", "From the last reading to the first."] },
  },
  c: {
    plateau: "Which board?", plateaux: ["Small board", "Medium board", "Large board"], cartes: (n) => `${n} card${pl(n)}`, pts: (n) => `+${n}`, deux: "Two cards will fly off.",
    regard: "How long do you want to look?", regards: ["Brief", "Medium", "Long"], sable: (n) => `You have ${n} s of sand left.`, sec: "Not enough sand",
    lanterne: "Which condition?", passent: (n) => `${n} cards will go by.`,
    garde: "Which row do you guard?", bandes: ["Top row", "Middle row", "Bottom row"], avance: (n) => `If the card is there, you get a ${n} s head start.`, gardeCalme: "Calm game: speed doesn't count. Look closely at the cards on the table.", table: "The cards on the table",
    relie: "Which table?", paires: "Pairs", familles: "Families", parFil: (n, t) => `${n} per right thread, ${t} more for a full web`,
    ose: "How many will you pick?", oser: (n) => `${n} cards`, surN: (n, p) => `Out of ${n} cards, ${p > 1 ? `${p} lie` : "one lies"}.`,
    frise: "Which frieze?", friseN: (n) => `Frieze ${n}`, trous: (n) => `${n} card${pl(n)} to place`, finie: "Finished", seule: "The whole room is working on this frieze.",
    coin: "Which corner will you take?", coinN: (n) => `Corner ${n}`, coinTourne: "Your corner this time", besoin: (n) => `It takes ${n} right answer${pl(n)} to light a corner.`, pris: (l) => `With ${l}`, lampes: (a, b) => `${a} of ${b} lamps`,
    lectures: "How many readings in a row?", lecture: (n) => `${n} reading${pl(n)}`, chacune: (n) => `${n} point${pl(n)} for each card recognised`,
    pile: "Which pile?", ranger: (n) => `${n} cards to sort`, vif: (n) => `The fastest player climbs ${n} more step${pl(n)}.`,
    arme: "Which card will you play?", cible: "Which banner do you aim at?", force: (n) => `Strength ${n}`, sue: (n) => (n ? `Right ${n} time${pl(n)}` : "To learn"), etendard: (n) => `Banner ${n}`, tissu: (n, m) => `${n} of ${m}`, tombe: "Fallen",
    dos: "Which back will you turn over?", dosN: ["The blue back", "The green back", "The red back"], avant: (l) => `Last time: ${l}.`, secret: "Nobody knows what it hides.",
    coupOeil: "Which look?", bref: "Brief look", long: "Long look", brefAide: "Half the time, more points.", longAide: "All the time you need.", plateauN: (n) => `This board has ${n} cards.`, grande: "You are at the main table.", repeches: "You are at the second-chance table.",
    coup: "Which move?", vifC: "Quick move", fort: "Strong move", vifAide: "One reading. The guard drops by 1.", fortAide: "Two readings. The guard drops by 2.", theme: "What will the next theme be?", themeNow: (x) => `This round's theme: ${x}.`, porte: (n) => `${n} wears the crown.`, toiRoi: "You wear the crown. Answer right to keep it strong.",
    natte: "Which mat?", natteN: (n) => `Mat ${n}`, restent: (n) => `${n} card${pl(n)}`, vide: "Empty", camps: (a, b) => `Us ${a}, them ${b}`, lues: (n) => `${n} reading${pl(n)} per mat each round.`,
  },
  camps: { ici: "on your side", face: "on the other side", rouge: "on the red side", bleu: "on the blue side", nous: "Your side takes it.", eux: "The other side takes it.", aRouge: "The red side takes it.", aBleu: "The blue side takes it.", egal: "Both sides are level there." },
  hud: { pts: (n) => `${n} point${pl(n)}`, ouvertes: (a, b) => `${a} of ${b} open`, lanternes: (a, b) => `${a} of ${b} lanterns`, duel: (a, b) => `${a} to ${b}`, lampes: (a, b) => `${a} of ${b} lamps`, marche: (a, b) => `step ${a} of ${b}`, frises: (a) => `${a} frieze${pl(a)} finished`, etendards: (a, b) => `banners standing: ${a} to ${b}`, grande: "main table", repeches: "second-chance table", couronne: "you wear the crown", nattes: (a, b) => `us ${a}, them ${b}` },
  fin: {
    gagne: "Well played!", perdu: "Game over", raisons: { total: "The last card has been read; time to count.", plateau: "A whole board has been opened.", sable: "The sand has run out.", phares: "The house shines with all its lanterns.", nuit: "Night falls on the lanterns.", duel: "The duel is over.", frises: "All three friezes are finished.", "frises-perdues": "There were still gaps in the friezes.", memoire: "The room remembered everything.", "memoire-perdue": "Some lamps were missing.", sommet: "The top has been reached.", escalier: "The stairs close.", etendards: "Three banners have fallen.", egalite: "A draw: nobody wins, everybody played.", debout: "We count the banners still standing.", finale: "The great board is put away.", couronne: "The crown takes a rest.", karuta: "The last mat is folded." },
    perles: (n) => `+${n} bead${pl(n)}`, xp: (n) => `+${n} XP`, rang: (r) => `New rank: ${r}`, perduNote: "Your right answers still count: your beadwork grows, and never shrinks.", encore: "Play again", autre: "Another mode", revoir: "To review", justes: (a, b) => `${a} right out of ${b}`, lecon: "See the lesson", classement: "Around the mat", points: "points", pause: "You have been playing for a good while. Take a break: memory keeps working while you rest.",
  },
};
