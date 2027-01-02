/** Textes du Royaume des Règles. Même règle que univers.ts : l'anglais fournit les mêmes clés. */
import { dossiersEn, dossiersFr, mondesEn, mondesFr } from "./royaume-mondes";
import { modesEn, modesFr } from "./royaume-modes";
import { typographie } from "./typographie";

type L = readonly string[];
const s = (n: number, one = "", many = "s") => (n > 1 ? many : one);
const pl = (n: number, one = "", many = "s") => (n === 1 ? one : many);

export const royaumeFr = typographie({
  lang: "fr" as "fr" | "en", colon: " : ", name: "Le Royaume des Règles", tag: "Un royaume de bois peint où chaque porte a sa loi, et où l'on a le droit de changer les lois.",
  ranks: ["Pion", "Page", "Cavalier", "Fou du roi", "Tour", "Régent", "Maître des règles"] as L, queen: "Dame Oblique", nul: "Nul",
  intro: [
    { t: "Le Royaume des Règles", x: "Au milieu d'un damier sans fin, il y a un royaume de bois peint. Ici, rien n'est interdit sans raison." },
    { t: "Dame Oblique", x: "Sa reine marche toujours en diagonale. Elle dit que la ligne droite manque d'idées." },
    { t: "Nul", x: "Nul est un dé sans aucun point. On peut le lancer autant qu'on veut : ici, rien n'arrive par hasard." },
    { t: "Ton pion", x: "Tu entres comme tout le monde, par la première case. Lis la règle, joue avec, puis change-la." },
  ],
  skip: "Passer", next: "Suite", replayIntro: "Revoir l'arrivée au royaume",
  sound: { title: "Son", effects: "Bruits", music: "Musique", ask: "Avec ou sans le son ?", on: "Avec le son", off: "Sans le son" },
  hub: { hello: (n: string) => `Bienvenue, ${n}.`, pick: "Sur quelle case te poses-tu ?", live: "Parties en cours", resume: "Reprendre", waiting: "On t'attend", classMatch: (c: string) => `Partie de ${c}`, levelMatch: (n: number) => `${n} pion${s(n)} déjà en place`, join: "Entrer", played: (n: number, w: number) => (n ? `${n} partie${s(n)}, ${w} gagnée${s(w)}` : "Jamais jouée"), file: "Mon coffre", back: "Quitter le royaume", wall: "Les quinze cases du royaume", code: "J'ai un code de partie", codeLabel: "Code à 6 signes", joinCode: "Rejoindre", tour: "La case dorée" },
  file: { title: "Mon coffre", points: (n: number) => `${n} point${s(n)} de malice`, next: (n: number, r: string) => `Encore ${n} pour devenir ${r}`, top: "Le plus haut rang. Le royaume joue selon tes règles.", items: "Pièces gagnées", noItems: "Une pièce t'attend pour chaque jeu gagné. Le coffre est vide pour l'instant.", how: "La malice compte chaque réponse donnée, chaque réponse juste, les parties gagnées et celles jouées à plusieurs. Elle ne baisse jamais.", stars: (n: number) => `${n} étoile${s(n)} sur 3` },
  prep: {
    title: "Préparer la partie", rules: "La règle du jeu", win: "Tu gagnes si", lose: "Tu perds si", who: "Avec qui ?", solo: "Seul", soloHint: "Sans horloge, à ton rythme.", level: "Avec ma classe de niveau", levelHint: (l: string) => `Un autre élève de ${l} peut te rejoindre. Départ dans 40 secondes.`, code: "Avec un code", codeHint: "Tu donnes le code à tes camarades.",
    fill: "Des guerriers de l'arène prennent les places libres.", miss: "Une réponse ratée ne fait rien bouger et n'enlève aucun point.", missTeam: "En équipe, les guerriers de ton camp attendent qu'un élève réponde juste.", tokens: "Les jetons et les écus sont des points du jeu. Ils ne s'achètent pas.",
    subjects: "Matières", all: "Toutes", chapters: (n: number) => (n ? `${n} chapitre${s(n)} choisi${s(n)}` : "Tous les chapitres"), pickChapters: "Choisir des chapitres", variant: "Variante", difficulty: "Difficulté", levels: ["Douce", "Franche", "Rude"] as L, length: "Durée", short: "Courte", long: "Complète", clock: "Temps par manche", clocks: { 0: "Sans limite", 90: "1 min 30", 150: "2 min 30", 240: "4 min" } as Record<number, string>,
    start: "Jouer", open: "Ouvrir la partie", find: "Chercher des joueurs", soon: "On installe les pièces", more: "Régler la partie", noQuestion: "Ta classe n'a pas encore d'exercices pour jouer ici. Reviens bientôt.",
  },
  lobby: { title: "Autour du plateau", code: "Code à donner", copy: "Copier", copied: "Copié", waitHost: "La personne qui a ouvert la partie donne le départ.", teacher: "Ton enseignant donne le départ.", starts: "Départ dans", go: "Lancer la partie", change: "Changer de camp", count: (n: number) => `${n} pion${s(n)} en place`, leave: "Quitter", you: "Toi" },
  camps: ["Camp Lagune", "Camp Mandarine"] as L, count: ["La règle", "3", "2", "1", "Jouez"] as L,
  play: {
    round: (a: number, b: number) => `Manche ${a} sur ${b}`, left: "Temps", notebook: "À toi de jouer", tap: "Touche le plateau, ou choisis ici.", confirm: "Valider", send: "Répondre", answer: "Réponds juste pour que ton coup compte", judging: "Correction", ok: "Réussi", half: "À moitié", ko: "Raté", seeRound: "Voir la manche", goOn: "Continuer", wait: "Ton coup est posé. On attend les autres.", ready: (a: number, b: number) => `${a} sur ${b} prêts`, out: "Tu as fini. Les autres jouent encore.", watch: "Tu regardes la partie.", report: "La manche", quiet: "Rien n'a bougé.", hurry: "À la fin du temps, ton tour passe.",
    leave: "Quitter la partie", leaveSure: "Un guerrier de l'arène prendra ta suite, et ta place reste gardée. Quitter ?", leaveSolo: "Quitter arrête la partie pour de bon. Pour la reprendre plus tard, choisis la pause.", pause: "Faire une pause", stay: "Rester", yesLeave: "Quitter", cancelled: "Cette partie n'a pas pu commencer.", relayed: "Un guerrier a joué à ta place. Tu peux reprendre maintenant.", lost: "Connexion perdue. On réessaie.", signals: "Dire quelque chose", signal: ["Je m'en occupe", "Bien vu", "Attention", "On y est presque", "Merci"] as L, you: "Toi", missed: "Raté", held: "Ton camp attend",
  },
  volume: {
    load: "On installe la cour", ask: "Quelle pièce, et où ?", book: "Carnet", close: "Fermer", boards: "Les autres plateaux", empty: "Encore rien.",
    inconnu: { drag: "Prends une pièce sur son coussin et pose-la sur une case.", mouse: "Attrape une pièce sur son coussin et pose-la sur une case.", chosen: (p: string) => `Choisis une case pour ${p}.`, put: (p: string) => `Poser ${p}`, put0: "Poser", on: (p: string, c: string) => `${p}, ${c}`, swap: (p: string) => `Elle remplace ${p}.`, of4: (n: number) => `${n} sur 4`, fog: "Brume", found: "But trouvé !", theirs: (n: string) => `${n} a trouvé le but`, take: (p: string, l: string) => `Prendre ${p}. Question : ${l}` },
    verite: { ask: "Quelle porte dit vrai ?", hold: "Pose la main sur une porte et garde-la : elle s'ouvre.", mouse: "Appuie sur une porte sans relâcher : elle s'ouvre.", more: "Appuie encore sur la porte, ou sur le bouton.", push: "Pousser la porte", pushSworn: "Jurer et pousser", sworn: "Juré", unswear: "Ne plus jurer", double: "Voix double !", room: (n: number) => `Salle ${n} !`, out: "La sortie !", wall: "Un mur !", tie: "Égalité : rien ne s'ouvre" },
    cachee: { ask: "Quelle carte pour la porte ?", law: "Quelle est la loi ?", out: "Cette loi est déjà écartée.", flick: "Lance une carte vers la porte, d'un coup de doigt.", mouse: "Attrape une carte et lance-la vers la porte.", push: "Lancer la carte", pass: "Elle passe !", back: "Renvoyée !", says: (n: string) => `${n} énonce une loi`, wrong: "Loi écartée", found: "La loi est trouvée !", take: (x: string, l: string) => `${x}. Question : ${l}`, show: (x: string) => `Lancer à la porte : ${x}` },
    inverse: { pull: "Pose le doigt sur une poignée, tire, et lâche.", mouse: "Appuie sur une poignée, tire, et lâche.", go: "Tirer la poignée", right: "La bonne question !", was: "C'était celle-ci", down: (n: number) => `${n} barreau${s(n, "", "x")} !`, ground: "Au sol !", theirs: (n: string) => `${n} touche le sol` },
    hasard: { hold: "Garde le doigt sur une de tes cases : ses graines montent dans ta main.", mouse: "Appuie sur une de tes cases sans relâcher.", sow: "Semer", takes: (n: number) => `Elle prend ${n} graine${s(n)}.`, none: "Elle ne prend rien.", took: (n: number, qui: string | null) => (qui ? `${qui} prend ${n} graine${s(n)}` : `${n} graine${s(n)} !`) },
  },
  end: {
    win: "Partie gagnée", lose: "Partie perdue", draw: "Égalité", elsewhere: "Quelqu'un d'autre l'emporte cette fois.", xp: (n: number) => `${n} XP`, merit: (n: number) => `${n} de malice`, rankUp: (r: string) => `Nouveau rang : ${r}`, review: "Les notions vues", right: (a: number, b: number) => `${a} juste${s(a)} sur ${b}`, lesson: "Revoir la leçon", again: "Rejouer", other: "Une autre case", table: "Le classement", points: "points", loseNote: "Une partie perdue rapporte quand même : ce que tu as revu reste.", rest: "Tu joues depuis un bon moment. Une pause aide à retenir ce que tu viens d'apprendre.", solution: "Ce qui était caché", score: "Résultat",
  },
  /** Les épreuves du Grand tournoi, et l'univers d'où elles viennent. */
  jeux: { "la-cible": "La Cible", "classe-contre-classe": "Classe contre classe", "les-deux-camps": "Les Deux Camps", "le-jeu-inconnu": "Le Jeu inconnu", "la-regle-cachee": "La Règle cachée", "le-pari-intellectuel": "Le Pari intellectuel", "le-createur-de-jeu": "Le Créateur de jeu", "le-jeu-inverse": "Le Jeu inversé", "la-partie-a-handicap": "La Partie à handicap", "le-marche-des-regles": "Le Marché des règles", "la-double-verite": "La Double vérité", "le-jeu-a-information-incomplete": "Le Jeu à information incomplète", "le-defi-du-maitre-du-jeu": "Le Défi du maître du jeu", "la-realite-inversee": "La Réalité inversée" } as Record<string, string>, univers: { "classe-furtive": "La Classe Furtive", "royaume-des-regles": "Le Royaume des Règles" } as Record<string, string>,
  ...modesFr, mondes: mondesFr, dossiers: dossiersFr,
});
export type RoyaumeTexte = typeof royaumeFr;

export const royaumeEn: RoyaumeTexte = {
  lang: "en", colon: ": ", name: "The Kingdom of Rules", tag: "A painted wooden kingdom where every door has its law, and where you are allowed to change the laws.",
  ranks: ["Pawn", "Page", "Knight", "Jester", "Rook", "Regent", "Master of rules"], queen: "Dame Oblique", nul: "Nul",
  intro: [
    { t: "The Kingdom of Rules", x: "In the middle of an endless chequerboard stands a kingdom of painted wood. Nothing is forbidden here without a reason." },
    { t: "Dame Oblique", x: "Its queen always walks on the diagonal. She says straight lines have no ideas." },
    { t: "Nul", x: "Nul is a die without a single dot. Roll it as often as you like: nothing happens by chance here." },
    { t: "Your pawn", x: "You come in like everyone else, by the first square. Read the rule, play with it, then change it." },
  ],
  skip: "Skip", next: "Next", replayIntro: "Watch the arrival again",
  sound: { title: "Sound", effects: "Effects", music: "Music", ask: "With or without sound?", on: "With sound", off: "Without sound" },
  hub: { hello: (n) => `Welcome, ${n}.`, pick: "Which square do you land on?", live: "Games in progress", resume: "Resume", waiting: "Waiting for you", classMatch: (c) => `${c} game`, levelMatch: (n) => `${n} pawn${pl(n)} already in place`, join: "Enter", played: (n, w) => (n ? `${n} game${pl(n)}, ${w} won` : "Never played"), file: "My chest", back: "Leave the kingdom", wall: "The fifteen squares of the kingdom", code: "I have a game code", codeLabel: "6-character code", joinCode: "Join", tour: "The golden square" },
  file: { title: "My chest", points: (n) => `${n} wit point${pl(n)}`, next: (n, r) => `${n} more to become ${r}`, top: "The highest rank. The kingdom plays by your rules.", items: "Pieces won", noItems: "A piece is waiting for you for each game you win. The chest is empty for now.", how: "Wit counts every answer given, every right answer, games won, and games played with others. It never goes down.", stars: (n) => `${n} star${pl(n)} out of 3` },
  prep: {
    title: "Set up the game", rules: "The rule of the game", win: "You win if", lose: "You lose if", who: "With whom?", solo: "Alone", soloHint: "No clock, at your own pace.", level: "With my class level", levelHint: (l) => `Another ${l} student can join you. Starts in 40 seconds.`, code: "With a code", codeHint: "You give the code to your classmates.",
    fill: "Arena warriors take the free seats.", miss: "A missed answer moves nothing and takes no points away.", missTeam: "In teams, the warriors on your side wait for a student to answer right.", tokens: "Tokens and crowns are points in the game. They can't be bought.",
    subjects: "Subjects", all: "All", chapters: (n) => (n ? `${n} chapter${pl(n)} chosen` : "All chapters"), pickChapters: "Choose chapters", variant: "Variant", difficulty: "Difficulty", levels: ["Gentle", "Fair", "Tough"], length: "Length", short: "Short", long: "Full", clock: "Time per round", clocks: { 0: "No limit", 90: "1 min 30", 150: "2 min 30", 240: "4 min" },
    start: "Play", open: "Open the game", find: "Look for players", soon: "Setting up the pieces", more: "Adjust the game", noQuestion: "Your class has no exercises to play here yet. Come back soon.",
  },
  lobby: { title: "Around the board", code: "Code to share", copy: "Copy", copied: "Copied", waitHost: "The person who opened the game starts it.", teacher: "Your teacher starts it.", starts: "Starts in", go: "Start the game", change: "Change sides", count: (n) => `${n} pawn${pl(n)} in place`, leave: "Leave", you: "You" },
  camps: ["Team Lagoon", "Team Tangerine"], count: ["The rule", "3", "2", "1", "Play"],
  play: {
    round: (a, b) => `Round ${a} of ${b}`, left: "Time", notebook: "Your move", tap: "Touch the board, or choose here.", confirm: "Confirm", send: "Answer", answer: "Answer right so your move counts", judging: "Marking", ok: "Right", half: "Half right", ko: "Missed", seeRound: "See the round", goOn: "Continue", wait: "Your move is in. Waiting for the others.", ready: (a, b) => `${a} of ${b} ready`, out: "You are done. The others are still playing.", watch: "You are watching the game.", report: "The round", quiet: "Nothing moved.", hurry: "When time runs out, your turn passes.",
    leave: "Leave the game", leaveSure: "An arena warrior will take over, and your seat stays yours. Leave?", leaveSolo: "Leaving ends the game for good. To pick it up later, choose the break.", pause: "Take a break", stay: "Stay", yesLeave: "Leave", cancelled: "This game couldn't start.", relayed: "A warrior played for you. You can take over now.", lost: "Connection lost. Trying again.", signals: "Say something", signal: ["I'll handle it", "Well spotted", "Watch out", "Nearly there", "Thanks"], you: "You", missed: "Missed", held: "Your side waits",
  },
  volume: {
    load: "Setting up the court", ask: "Which piece, and where?", book: "Notebook", close: "Close", boards: "The other boards", empty: "Nothing yet.",
    inconnu: { drag: "Pick a piece up from its cushion and put it on a square.", mouse: "Grab a piece from its cushion and put it on a square.", chosen: (p) => `Choose a square for ${p}.`, put: (p) => `Place ${p}`, put0: "Place", on: (p, c) => `${p}, ${c}`, swap: (p) => `It replaces ${p}.`, of4: (n) => `${n} of 4`, fog: "Fog", found: "Goal found!", theirs: (n) => `${n} found the goal`, take: (p, l) => `Take ${p}. Question: ${l}` },
    verite: { ask: "Which door tells the truth?", hold: "Put your hand on a door and keep it there: it opens.", mouse: "Press a door and hold: it opens.", more: "Press the door again, or the button.", push: "Push the door", pushSworn: "Swear and push", sworn: "Sworn", unswear: "Stop swearing", double: "Double vote!", room: (n) => `Room ${n}!`, out: "The way out!", wall: "A wall!", tie: "A tie: nothing opens" },
    cachee: { ask: "Which card for the gate?", law: "What is the law?", out: "That law is already ruled out.", flick: "Flick a card towards the gate.", mouse: "Grab a card and throw it at the gate.", push: "Throw the card", pass: "It gets through!", back: "Sent back!", says: (n) => `${n} states a law`, wrong: "Law ruled out", found: "The law is found!", take: (x, l) => `${x}. Question: ${l}`, show: (x) => `Throw at the gate: ${x}` },
    inverse: { pull: "Put your finger on a handle, pull, and let go.", mouse: "Press a handle, pull, and let go.", go: "Pull the handle", right: "The right question!", was: "It was this one", down: (n) => `${n} rung${s(n)}!`, ground: "On the ground!", theirs: (n) => `${n} touches the ground` },
    hasard: { hold: "Keep your finger on one of your pits: its seeds rise into your hand.", mouse: "Press one of your pits and hold.", sow: "Sow", takes: (n) => `It takes ${n} seed${s(n)}.`, none: "It takes nothing.", took: (n, qui) => (qui ? `${qui} takes ${n} seed${s(n)}` : `${n} seed${s(n)}!`) },
  },
  end: {
    win: "Game won", lose: "Game lost", draw: "A tie", elsewhere: "Someone else takes it this time.", xp: (n) => `${n} XP`, merit: (n) => `${n} wit`, rankUp: (r) => `New rank: ${r}`, review: "What you practised", right: (a, b) => `${a} right out of ${b}`, lesson: "Go over the lesson", again: "Play again", other: "Another square", table: "The standings", points: "points", loseNote: "A lost game still pays: what you went over stays with you.", rest: "You have been playing for a good while. A break helps you remember what you have just learned.", solution: "What was hidden", score: "Result",
  },
  jeux: { "la-cible": "The Target", "classe-contre-classe": "Class against Class", "les-deux-camps": "The Two Camps", "le-jeu-inconnu": "The Unknown Game", "la-regle-cachee": "The Hidden Rule", "le-pari-intellectuel": "The Mind Bet", "le-createur-de-jeu": "The Game Maker", "le-jeu-inverse": "The Upside-down Game", "la-partie-a-handicap": "The Handicap Race", "le-marche-des-regles": "The Market of Rules", "la-double-verite": "The Double Truth", "le-jeu-a-information-incomplete": "The Incomplete Picture", "le-defi-du-maitre-du-jeu": "The Game Master's Challenge", "la-realite-inversee": "The Altered World" }, univers: { "classe-furtive": "The Stealth Class", "royaume-des-regles": "The Kingdom of Rules" },
  ...modesEn, mondes: mondesEn, dossiers: dossiersEn,
};
