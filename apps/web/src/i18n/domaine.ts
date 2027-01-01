/** Textes du Domaine : l'habillage commun aux quinze modes. L'anglais fournit les mêmes clés. */
import { jeuEn, jeuFr } from "./domaine-jeu";
import { typographie } from "./typographie";

const s = (n: number, one = "", many = "s") => (n > 1 ? many : one);
const pl = (n: number, one = "", many = "s") => (n === 1 ? one : many);
type L = readonly string[];

export const domaineFr = typographie({
  ...jeuFr,
  colon: " : ", lang: "fr", name: "Le Domaine", tag: "Chaque soir, le Domaine se referme tout seul. Prépare ton plan, et sors avant l'aube.",
  ranks: ["Bonnet de nuit", "Pied léger", "Guette-lune", "Porte-lanterne", "Passe-muraille", "Gant de velours", "Phalène"] as L,
  intro: [
    { t: "Le jour, on y est bien", x: "Le Domaine, c'est un jardin, des ateliers, une grande bibliothèque. Tout le monde peut entrer." },
    { t: "Puis la cloche sonne", x: "Chaque soir, le Domaine se referme tout seul. Les grilles tombent et les Veilleurs se lèvent : de grandes lanternes sur pattes, avec un œil rond." },
    { t: "Il faut un plan", x: "Être vu n'est pas grave. On te raccompagne au salon, on te sert un chocolat chaud, et tout est à refaire. Alors on se prépare, à plusieurs." },
    { t: "Suis la phalène", x: "Ce papillon de nuit connaît toutes les sorties. Une bonne réponse, et quelque chose s'ouvre." },
  ],
  skip: "Passer", next: "Suite", replayIntro: "Revoir l'histoire",
  sound: { title: "Son", effects: "Bruits", music: "Musique", ask: "Avec ou sans le son ?", on: "Avec le son", off: "Sans le son" },
  hub: {
    hello: (n: string) => `Bonsoir, ${n}.`, pick: "La nuit commence. Par où veux-tu sortir ?", live: "Parties en cours", resume: "Reprendre", waiting: "On t'attend", classMatch: (c: string) => `Partie de ${c}`, levelMatch: (n: number) => `${n} joueur${s(n)} déjà là`, join: "Entrer",
    played: (n: number, w: number) => (n ? `${n} partie${s(n)}, ${w} gagnée${s(w)}` : "Jamais joué"), book: "Mon trousseau", back: "Tous les univers",
    hours: [{ h: "19 h", x: "La cloche sonne" }, { h: "22 h", x: "Les lampes tournent" }, { h: "Minuit", x: "Sous les planches" }, { h: "3 h", x: "Chacun de son côté" }, { h: "L'aube", x: "Dehors" }] as readonly { h: string; x: string }[],
  },
  book: {
    title: "Mon trousseau", points: (n: number) => `${n} point${s(n)} de nuit`, next: (n: number, r: string) => `Encore ${n} pour devenir ${r}`, top: "Le plus haut titre. Les Veilleurs te saluent.", items: "Les clés", noItems: "Chaque mode gagné ajoute une clé à l'anneau. Il est vide pour l'instant.", how: "Les points de nuit comptent chaque réponse donnée, chaque réponse juste, les victoires et les parties jouées à plusieurs. Ils ne baissent jamais.", stars: (n: number) => `${n} phalène${s(n)} sur 3`, missing: (n: number) => `${n} clé${s(n)} encore à trouver`,
    item: {
      "le-plan-d-evasion": "Clé du jardin", "la-collecte-d-informations": "Clé de la façade", "le-compte-a-rebours": "Clé de l'enfilade", "le-gardien": "Clé des haies", "les-ressources-limitees": "Clé de la malle", "le-plan-secret": "Clé du grenier", "la-taupe": "Clé du tunnel", "la-porte-interdite": "Clé de la grande porte",
      "la-carte-incomplete": "Clé des caves", "le-sauvetage": "Clé des couloirs", "la-double-mission": "Clé des leviers", "la-fausse-sortie": "Clé de la vraie porte", "la-nuit-de-l-evasion": "Clé de minuit", "la-survie-en-foret": "Clé de la cabane", "l-evasion-ultime": "Clé de la grande grille",
      "saison-0": "Sceau de la brume", "saison-1": "Sceau du gel", "saison-2": "Sceau de la fête", "saison-3": "Sceau de l'orage",
    } as Record<string, string>,
  },
  prep: {
    title: "Préparer la sortie", rules: "Comment ça se joue", win: "C'est gagné si", lose: "C'est perdu si", who: "Avec qui ?", solo: "Seul", soloHint: "Sans horloge, à ton rythme.", level: "Avec ma classe de niveau", levelHint: (l: string) => `Le premier élève de ${l} qui passe te rejoint. Départ dans 40 secondes.`, code: "Avec un code", codeHint: "Tu donnes le code à tes camarades.",
    fill: "Des guerriers de l'arène prennent les places libres.", subjects: "Matières", all: "Toutes", chapters: (n: number) => (n ? `${n} chapitre${s(n)} choisi${s(n)}` : "Tous les chapitres"), pickChapters: "Choisir des chapitres", variant: "Variante", difficulty: "Difficulté", levels: ["Douce", "Normale", "Corsée"] as L, length: "Durée", short: "Courte", long: "Complète", clock: "Temps par manche", clocks: { 0: "Sans limite", 90: "1 min 30", 150: "2 min 30", 240: "4 min" } as Record<number, string>, start: "Commencer", open: "Ouvrir la partie", find: "Trouver des joueurs", soon: "On allume les lanternes", more: "Régler la partie", noQuestion: "Ta classe n'a pas encore d'exercices pour jouer ici. Reviens bientôt.",
  },
  lobby: { title: "Au salon", code: "Code à donner", copy: "Copier", copied: "Copié", waitHost: "La personne qui a ouvert la partie donne le départ.", teacher: "Ton enseignant donne le départ.", starts: "Départ dans", go: "Donner le départ", count: (n: number) => `${n} personne${s(n)} présente${s(n)}`, leave: "Quitter", you: "Toi" },
  count: ["Chut", "3", "2", "1", "On y va"] as L,
  play: {
    round: (a: number, b: number) => `Manche ${a} sur ${b}`, left: "Temps", confirm: "C'est décidé", tap: "Touche le décor, ou choisis ici.", answer: "Réponds pour réussir", send: "Répondre", judging: "Correction", ok: "Réussi", half: "À moitié", ko: "Raté", seeRound: "Voir la manche", goOn: "Continuer", wait: "Tu as fini. On attend les autres.", ready: (a: number, b: number) => `${a} sur ${b} prêts`, watch: "Tu regardes la partie.", done: "Ta part est faite. Tu regardes la suite.", report: "Ce qui s'est passé", quiet: "Rien ne bouge.",
    leave: "Quitter la partie", leaveSure: "Un guerrier de l'arène prendra ta suite, et ta place reste gardée. Quitter ?", leaveSolo: "La partie s'arrêtera ici. Pour la garder, fais simplement une pause : elle t'attendra.", stay: "Rester", yesLeave: "Quitter", pause: "Faire une pause", relayed: "Tu étais absent : un guerrier de l'arène a tenu ta place. Tu la reprends.", cancelled: "Cette partie a été arrêtée.", you: "Toi", lost: "Connexion perdue. On réessaie.", hurry: "Prends le temps de lire : une manche sans réponse ne retire rien.", signals: "Signaux", mates: "Ce que font les autres",
    signal: ["Bien joué", "Je fais pareil", "Je m'occupe d'autre chose", "Besoin d'aide ici", "Attention", "Merci"] as L,
  },
  end: {
    win: "Dehors", lose: "Raccompagnés", loseSolo: "Raccompagné au salon", draw: "Égalité", points: "points", xp: (n: number) => `${n} XP`, merit: (n: number) => `${n} point${s(n)} de nuit`, rankUp: (r: string) => `Nouveau titre : ${r}`, review: "Les notions vues", right: (a: number, b: number) => `${a} juste${s(a)} sur ${b}`, lesson: "Revoir la leçon", again: "Rejouer", other: "Autre mode", table: "Le groupe", trace: "Ce qu'il en reste", loseNote: "Une nuit manquée rapporte quand même : ce que tu as revu reste.", rest: "Tu joues depuis un bon moment. Une pause aide à retenir ce que tu viens d'apprendre.",
  },
});

export const domaineEn: typeof domaineFr = {
  ...jeuEn,
  colon: ": ", lang: "en", name: "The Estate", tag: "Every evening the Estate locks itself. Make your plan, and get out before dawn.",
  ranks: ["Nightcap", "Light Foot", "Moon Watcher", "Lantern Bearer", "Wall Walker", "Velvet Glove", "Moth"],
  intro: [
    { t: "A lovely place by day", x: "The Estate is a garden, workshops and a great library. Everyone is welcome in." },
    { t: "Then the bell rings", x: "Every evening the Estate locks itself. The gates drop and the Watchlamps get up: tall lanterns on legs, with one round eye." },
    { t: "You need a plan", x: "Being seen is nothing terrible. They walk you back to the lounge, serve you hot chocolate, and you start all over. So we prepare, together." },
    { t: "Follow the moth", x: "This night butterfly knows every way out. One right answer, and something opens." },
  ],
  skip: "Skip", next: "Next", replayIntro: "See the story again",
  sound: { title: "Sound", effects: "Effects", music: "Music", ask: "With or without sound?", on: "Sound on", off: "Sound off" },
  hub: {
    hello: (n) => `Good evening, ${n}.`, pick: "Night is falling. Which way out will you try?", live: "Games in progress", resume: "Resume", waiting: "They're waiting for you", classMatch: (c) => `${c} game`, levelMatch: (n) => `${n} player${pl(n)} already here`, join: "Enter",
    played: (n, w) => (n ? `${n} game${pl(n)}, ${w} won` : "Never played"), book: "My key ring", back: "All worlds",
    hours: [{ h: "7 pm", x: "The bell rings" }, { h: "10 pm", x: "The lamps sweep round" }, { h: "Midnight", x: "Under the floorboards" }, { h: "3 am", x: "Each on their own side" }, { h: "Dawn", x: "Outside" }],
  },
  book: {
    title: "My key ring", points: (n) => `${n} night point${pl(n)}`, next: (n, r) => `${n} more to become ${r}`, top: "The highest title. The Watchlamps greet you.", items: "Keys", noItems: "Every mode you win adds a key to the ring. It's empty for now.", how: "Night points count every answer given, every right answer, wins and games played with others. They never go down.", stars: (n) => `${n} moth${pl(n)} out of 3`, missing: (n) => `${n} key${pl(n)} still to find`,
    item: {
      "le-plan-d-evasion": "Garden key", "la-collecte-d-informations": "House front key", "le-compte-a-rebours": "Hallway key", "le-gardien": "Hedge key", "les-ressources-limitees": "Trunk key", "le-plan-secret": "Attic key", "la-taupe": "Tunnel key", "la-porte-interdite": "Great door key",
      "la-carte-incomplete": "Cellar key", "le-sauvetage": "Corridor key", "la-double-mission": "Lever key", "la-fausse-sortie": "True door key", "la-nuit-de-l-evasion": "Midnight key", "la-survie-en-foret": "Cabin key", "l-evasion-ultime": "Main gate key",
      "saison-0": "Mist seal", "saison-1": "Frost seal", "saison-2": "Festival seal", "saison-3": "Storm seal",
    },
  },
  prep: {
    title: "Get ready", rules: "How it plays", win: "You win if", lose: "You lose if", who: "Who with?", solo: "On my own", soloHint: "No clock, at your own pace.", level: "With my year group", levelHint: (l) => `The first ${l} student to come along joins you. Starts in 40 seconds.`, code: "With a code", codeHint: "You give the code to your classmates.",
    fill: "Arena fighters take the empty places.", subjects: "Subjects", all: "All", chapters: (n) => (n ? `${n} chapter${pl(n)} chosen` : "All chapters"), pickChapters: "Choose chapters", variant: "Variant", difficulty: "Difficulty", levels: ["Gentle", "Normal", "Tough"], length: "Length", short: "Short", long: "Full", clock: "Time per round", clocks: { 0: "No limit", 90: "1 min 30", 150: "2 min 30", 240: "4 min" }, start: "Start", open: "Open the game", find: "Find players", soon: "Lighting the lanterns", more: "Game settings", noQuestion: "Your class has no exercises to play here yet. Come back soon.",
  },
  lobby: { title: "In the lounge", code: "Code to share", copy: "Copy", copied: "Copied", waitHost: "Whoever opened the game gives the start.", teacher: "Your teacher gives the start.", starts: "Starts in", go: "Start the game", count: (n) => `${n} ${n === 1 ? "person" : "people"} here`, leave: "Leave", you: "You" },
  count: ["Hush", "3", "2", "1", "Go"],
  play: {
    round: (a, b) => `Round ${a} of ${b}`, left: "Time", confirm: "That's my choice", tap: "Touch the scene, or choose here.", answer: "Answer to succeed", send: "Answer", judging: "Marking", ok: "Right", half: "Half right", ko: "Missed", seeRound: "See the round", goOn: "Continue", wait: "You're done. Waiting for the others.", ready: (a, b) => `${a} of ${b} ready`, watch: "You are watching this game.", done: "Your part is done. Watch what happens next.", report: "What happened", quiet: "Nothing moves.",
    leave: "Leave the game", leaveSure: "An arena fighter will take over, and your place is kept. Leave?", leaveSolo: "The game will end here. To keep it, just take a break: it will wait for you.", stay: "Stay", yesLeave: "Leave", pause: "Take a break", relayed: "You were away: an arena fighter held your place. You take it back now.", cancelled: "This game was stopped.", you: "You", lost: "Connection lost. Trying again.", hurry: "Take your time to read: a round without an answer takes nothing away.", signals: "Signals", mates: "What the others are doing",
    signal: ["Well done", "I'll do the same", "I'll take care of something else", "Help needed here", "Careful", "Thanks"],
  },
  end: {
    win: "Outside", lose: "Walked back", loseSolo: "Walked back to the lounge", draw: "A tie", points: "points", xp: (n) => `${n} XP`, merit: (n) => `${n} night point${pl(n)}`, rankUp: (r) => `New title: ${r}`, review: "What you practised", right: (a, b) => `${a} right out of ${b}`, lesson: "Review the lesson", again: "Play again", other: "Another mode", table: "The group", trace: "What's left of it", loseNote: "A missed night still counts: what you practised stays with you.", rest: "You have been playing for a while. A break helps you remember what you just learned.",
  },
};
