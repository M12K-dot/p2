/** Textes du Grand Plateau. Même règle que univers.ts : l'anglais fournit les mêmes clés. */
import { modesEn, modesFr } from "./plateau-modes";
import { typographie } from "./typographie";

const s = (n: number, one = "", many = "s") => (n > 1 ? many : one);
const pl = (n: number, one = "", many = "s") => (n === 1 ? one : many);
type L = readonly string[];

export const plateauFr = typographie({
  ...modesFr,
  colon: " : ", name: "Le Grand Plateau", tag: "Chaque soir, le vent efface le plateau. Chaque matin, il faut le reprendre, pierre après pierre.",
  ranks: ["Grain de sable", "Gravier", "Galet", "Dalle", "Borne", "Pilier", "Montagne"] as L, master: "Le vieux Socle", lizard: "Cric",
  stones: ["Basalte", "Craie", "Latérite", "Malachite"] as L, camps: ["le basalte", "la craie", "la latérite", "la malachite"] as L, myCamp: "ton camp",
  intro: [
    { t: "Le vent", x: "Au milieu du sable, il y a un plateau. Chaque nuit, le vent passe et l'efface." },
    { t: "Le vieux Socle", x: "Le vieux Socle a vu toutes les parties. Il joue lentement. Il n'oublie rien. Cric, l'agame, compte les points." },
    { t: "Ta pierre", x: "Ici, une bonne réponse devient une pierre. Une réponse ratée reste du sable : elle ne fait rien bouger." },
    { t: "Le matin", x: "Le plateau est vide, et il est tôt. À toi de choisir la première case." },
  ],
  skip: "Passer", next: "Suite", replayIntro: "Revoir l'histoire",
  sound: { title: "Son", effects: "Bruits", music: "Musique", ask: "Avec ou sans le son ?", on: "Avec le son", off: "Sans le son" },
  hub: { hello: (n: string) => `Te voilà, ${n}.`, pick: "Choisis ton plateau", live: "Parties en cours", resume: "Reprendre", waiting: "On t'attend", classMatch: (c: string) => `Partie de ${c}`, levelMatch: (n: number) => `${n} joueur${s(n)} déjà là`, join: "Entrer", played: (n: number, w: number) => (n ? `${n} partie${s(n)}, ${w} gagnée${s(w)}` : "Jamais jouée"), file: "Mon cairn", back: "Quitter le plateau", code: "J'ai un code de partie", codeLabel: "Code à 6 signes", joinCode: "Rejoindre" },
  file: { title: "Mon cairn", points: (n: number) => `${n} point${s(n)} d'assise`, next: (n: number, r: string) => `Encore ${n} pour devenir ${r}`, top: "Le plus haut rang. Le vent te contourne.", items: "Plateaux conquis", noItems: "Chaque mode gagné pose ici sa pierre. Le sable est encore lisse.", how: "L'assise compte chaque réponse donnée, chaque réponse juste, les parties gagnées et celles jouées à plusieurs. Elle ne baisse jamais.", stars: (n: number) => `${n} médaille${s(n)} sur 3` },
  prep: {
    title: "Préparer la partie", rules: "Comment on joue", win: "Tu gagnes si", lose: "Tu perds si", who: "Avec qui ?", solo: "Seul", soloHint: "Sans horloge, à ton rythme.", level: "Avec ma classe de niveau", levelHint: (l: string) => `Un autre élève de ${l} peut te rejoindre. Départ dans 40 secondes.`, code: "Avec un code", codeHint: "Tu donnes le code à tes camarades.",
    fill: "Des guerriers de l'arène prennent les places libres.", miss: "Une réponse ratée ne pose rien et n'enlève rien. En équipe, tes alliés attendent qu'un élève du camp réponde juste.", subjects: "Matières", all: "Toutes", chapters: (n: number) => (n ? `${n} chapitre${s(n)} choisi${s(n)}` : "Tous les chapitres"), pickChapters: "Choisir des chapitres", variant: "Variante", difficulty: "Difficulté", levels: ["Facile", "Moyenne", "Difficile"] as L, length: "Durée", short: "Courte", long: "Complète", clock: "Temps par manche", clocks: { 0: "Sans limite", 90: "1 min 30", 150: "2 min 30", 240: "4 min" } as Record<number, string>,
    start: "Commencer", open: "Ouvrir la partie", find: "Chercher des joueurs", soon: "On ratisse le sable", more: "Plus de réglages", noQuestion: "Ta classe n'a pas encore d'exercices pour jouer ici. Reviens bientôt.",
  },
  lobby: { title: "Autour du plateau", code: "Code à donner", copy: "Copier", copied: "Copié", waitHost: "La personne qui a ouvert la partie donne le départ.", teacher: "Ton enseignant donne le départ.", starts: "Départ dans", go: "Commencer la partie", change: "Changer de camp", count: (n: number) => `${n} joueur${s(n)} présent${s(n)}`, leave: "Quitter", you: "Toi" },
  sides: ["Camp du basalte", "Camp de la craie"] as L,
  count: ["Le vent tombe", "3", "2", "1", "À toi"] as L,
  play: {
    round: (a: number, b: number) => `Manche ${a} sur ${b}`, left: "Temps", confirm: "Valider ce coup", send: "Répondre", answer: "Réponds juste pour que ta pierre se pose", judging: "Correction", ok: "Réussi", half: "À moitié", ko: "Raté", seeRound: "Voir la suite", goOn: "Continuer", wait: "Ton coup est prêt. On attend les autres.", ready: (a: number, b: number) => `${a} sur ${b} prêts`, out: "Tu as fini. Les autres terminent.", outSand: "Ton sablier est vide. Tes pierres restent, regarde la fin.", watch: "Tu regardes la partie.", report: "Ce qui s'est passé", quiet: "Rien n'a bougé sur le plateau.",
    leave: "Quitter la partie", leaveSure: "Un guerrier de l'arène prendra ta suite, et ta place reste gardée. Quitter ?", leaveSolo: "La partie s'arrêtera ici. Pour la garder, fais simplement une pause : elle t'attendra.", stay: "Rester", yesLeave: "Quitter", pause: "Faire une pause", relayed: "Tu étais absent : un guerrier de l'arène a tenu ta place. Tu la reprends.", cancelled: "Cette partie a été arrêtée.", you: "Toi", lost: "Connexion perdue. On réessaie.", hurry: "Prends le temps de lire : une manche sans réponse ne retire rien.", signals: "Signaux",
    signal: ["Bien joué", "J'ai un doute", "Regarde cette case", "Je m'occupe de ce côté", "Attention", "Merci"] as L, rule: "Revoir la règle",
  },
  act: {
    tap: "Touche une case qui brille.", list: "Choisir une case dans la liste", none: "Aucune case choisie", cell: (k: string) => `Case ${k}`, harder: "question plus dure", easier: "question plus facile", hidden: "matière cachée", score: "Le plateau", pts: (n: number) => `${n} point${s(n)}`, mates: (n: number) => `avec ${n} autre${s(n)}`, goal: (n: number) => `Arrivée à ${n}`,
    worth: (n: number) => `vaut ${n}`, clearings: (n: number) => (n ? `Tu tiens ${n} clairière${s(n)}.` : "Espace deux pierres pour ouvrir une clairière."),
    alertMine: (n: number, k: string) => `${n} de tes pierres n'${n > 1 ? "ont" : "a"} plus qu'une issue, en ${k}.`, alertFoe: (n: number, k: string) => `Pose en ${k} pour prendre ${n} pierre${s(n)}.`, catches: (n: number) => `prend ${n} pierre${s(n)}`, taken: (a: number, b: number) => `Pierres prises : ${a} par ton camp, ${b} par l'autre.`,
    steady: (n: number, m: number) => `Ta pierre, assise ${n} sur ${m}. Tu vas la caler.`, push: (n: number) => `Pierre d'en face, assise ${n}. Tu vas la pousser.`, free: "case libre", onTop: "au sommet", held: (a: number, b: number, n: number) => `Sommet : ${a} case${s(a)} à ton camp, ${b} à l'autre, sur ${n}.`, moves: "Le prochain sommet est déjà marqué sur la colline.",
    peak: (c: number, v: number) => `Piton : donne ${c} pierres, il en vaut ${v}.`, give: "Les pierres que tu donnes", given: (n: number, c: number) => `${n} sur ${c} au moins`, more: (n: number) => `Tu peux en ajouter ${n} pour passer devant une autre mise.`, auto: "Choisir pour moi", clear: "Tout reprendre", peakFar: "Étends-toi jusqu'à toucher un piton pour le prendre.",
    open: "Ouvrir", openHint: "La case est à toi. Une gemme vaut plus.", probe: "Sonder", probeHint: "Question plus facile. Ton camp apprend ce qu'elle cache.", probed: (gem: boolean): string => (gem ? "sondée : une gemme" : "sondée : pas de gemme"), already: "Cette case est déjà sondée.", gems: (n: number) => `${n} gemme${s(n)} encore cachée${s(n)}.`,
    size: "Taille du chantier", piece: "Pièce", sizes: ["Une pierre", "Deux pierres", "Trois pierres"] as L, sizeHints: ["Question simple", "Plus dure", "La plus dure"] as L, turn: "Tourner la pièce", noFit: "Elle ne tient pas ici : tourne-la ou change de case.", sand: (t: string) => `Il te reste ${t} de sable.`, sandHint: "Il coule dès que la question s'affiche.", left: (n: number) => `${n} dans le sac`, stock: "Sac commun",
    gesture: "Ton geste", gestures: { poser: ["Poser", "Prend une case."], contrer: ["Contrer", "Vise la case où l'autre va poser."], relier: ["Relier", "Prend deux petites cases voisines."] } as Record<string, [string, string]>, rest: "Repos : tu viens de contrer.", second: "Choisis maintenant la case voisine.", lowOnly: (n: number) => `Seules les cases qui valent ${n} ou moins se relient.`, veiled: "valeur voilée", duels: "Les autres duels", versus: (a: string, b: string) => `${a} contre ${b}`,
    need: (n: number, free: boolean) => `il en faut ${n}${free ? "" : " pour la reprendre"}`, sent: (n: number) => `${n} déjà envoyée${s(n)}`, city: (n: number) => `ville, vaut ${n}`, cut: (n: number) => (n ? `${n} de tes provinces ${n > 1 ? "sont coupées" : "est coupée"} de ta capitale et ne compte${n > 1 ? "nt" : ""} pas.` : "Toutes tes provinces sont reliées."), 
    bridge: "Ton pont est ouvert : pose où tu veux.", powers: "Les pouvoirs",
    todo: (n: number, r: number) => `Encore ${n} bloc${s(n)} à poser, en ${r} manche${s(r)}.`, key: "clé de voûte, entraîne un bloc de plus", tide: (n: number) => `L'eau monte après la manche ${n}.`, team: "Tout le monde bâtit la même porte.",
    joined: "Vos deux moitiés se touchent.", apart: "Rejoins le pavillon de ton allié.", main: (n: number) => `Votre plus grand territoire : ${n} case${s(n)}.`,
    grade: (n: number, m: number) => `Le vieux Socle joue au grade ${n} sur ${m}.`, eyes: (k: string) => `Il regarde ${k}. L'une est un leurre.`, eye: (k: string) => `Il veut la case ${k}.`, looked: "il la regarde",
    guard: "Ta province : tu vas la garder.", attack: (c: string) => `Province adverse (${c}).`, guarded: "gardée, il faut deux attaques", hand: "Tendre la main à", noHand: "Personne", offered: "te tend la main", bound: (n: number) => `traité, encore ${n} manche${s(n)}`, pactHint: "S'il te tend aussi la main, un traité vous lie.",
    nextMove: "Après cette manche", slide: { ligne: (n: number, d: number) => `La rangée ${n} glisse vers la ${d > 0 ? "droite" : "gauche"}.`, colonne: (k: string, d: number) => `La colonne ${k} glisse vers le ${d > 0 ? "bas" : "haut"}.` }, spin: (k: string, n: number, d: number) => `Le carré de ${n} sur ${n} qui part de ${k} tourne vers la ${d > 0 ? "droite" : "gauche"}.`, lands: (k: string) => `ta pierre finira en ${k}`, chain: (n: number) => `Ta plus longue chaîne : ${n} pierre${s(n)}.`,
    leg: (a: number, b: number) => `Étape ${a} sur ${b}`, double: (n: number) => `Dernière étape : points multipliés par ${n}.`, legs: "Les étapes",
  },
  words: { missed: "Raté, ta pierre reste sable", held: "Pas de bonne réponse : ton camp attend", clash: "Égalité : case libre", beaten: "Devancé", empty: "Vide", next: "Ensuite", hidden: "Cachée", summit: "Sommet", master: "Socle", hesitates: "Il hésite", seen: "Bien vu", joined: "Reliés !", treaty: "Traité ?", cut: "Coupées :", tide: "Marée : manche", bridge: "Pont ouvert : pose où tu veux", chain: "Chaîne de", last: "Dernière étape" },
  end: {
    win: "Le plateau est à toi", winTeam: "Le plateau est à vous", lose: "Le vent emporte celui-ci", draw: "À égalité", xp: (n: number) => `${n} XP`, merit: (n: number) => `${n} d'assise`, rankUp: (r: string) => `Nouveau rang : ${r}`, review: "Les notions vues", right: (a: number, b: number) => `${a} juste${s(a)} sur ${b}`, lesson: "Revoir la leçon", again: "Rejouer", other: "Un autre plateau", table: "Le classement", points: "points", loseNote: "Une partie perdue rapporte quand même : ce que tu as revu reste.", rest: "Tu joues depuis un bon moment. Une pause aide à retenir ce que tu viens d'apprendre.",
  },
});

export const plateauEn: typeof plateauFr = {
  ...modesEn,
  colon: ": ", name: "The Great Plateau", tag: "Every evening the wind wipes the board. Every morning it must be won back, stone by stone.",
  ranks: ["Grain of sand", "Gravel", "Pebble", "Slab", "Milestone", "Pillar", "Mountain"], master: "Old Socle", lizard: "Cric",
  stones: ["Basalt", "Chalk", "Laterite", "Malachite"], camps: ["basalt", "chalk", "laterite", "malachite"], myCamp: "your side",
  intro: [
    { t: "The wind", x: "In the middle of the sand there is a board. Every night the wind comes and wipes it." },
    { t: "Old Socle", x: "Old Socle has seen every game. He plays slowly. He forgets nothing. Cric the lizard keeps the score." },
    { t: "Your stone", x: "Here, a right answer becomes a stone. A missed answer stays sand: it moves nothing at all." },
    { t: "Morning", x: "The board is empty, and it is early. The first cell is yours to choose." },
  ],
  skip: "Skip", next: "Next", replayIntro: "See the story again",
  sound: { title: "Sound", effects: "Effects", music: "Music", ask: "With or without sound?", on: "With sound", off: "No sound" },
  hub: { hello: (n) => `Here you are, ${n}.`, pick: "Choose your board", live: "Games in progress", resume: "Resume", waiting: "They are waiting", classMatch: (c) => `Game for ${c}`, levelMatch: (n) => `${n} player${pl(n)} already here`, join: "Enter", played: (n, w) => (n ? `${n} game${pl(n)}, ${w} won` : "Never played"), file: "My cairn", back: "Leave the board", code: "I have a game code", codeLabel: "6-character code", joinCode: "Join" },
  file: { title: "My cairn", points: (n) => `${n} footing point${pl(n)}`, next: (n, r) => `${n} more to become ${r}`, top: "The highest rank. The wind goes around you.", items: "Boards conquered", noItems: "Each mode you win sets its stone here. The sand is still smooth.", how: "Footing counts every answer given, every right answer, games won and games played with others. It never goes down.", stars: (n) => `${n} medal${pl(n)} out of 3` },
  prep: {
    title: "Set up the game", rules: "How to play", win: "You win if", lose: "You lose if", who: "With whom?", solo: "Alone", soloHint: "No clock, at your own pace.", level: "With my year group", levelHint: (l) => `Another student in ${l} can join you. Starts in 40 seconds.`, code: "With a code", codeHint: "You give the code to your classmates.",
    fill: "Arena fighters take the empty places.", miss: "A missed answer places nothing and takes nothing away. In teams, your allies wait for a student on your side to answer right.", subjects: "Subjects", all: "All", chapters: (n) => (n ? `${n} chapter${pl(n)} chosen` : "All chapters"), pickChapters: "Choose chapters", variant: "Variant", difficulty: "Difficulty", levels: ["Easy", "Medium", "Hard"], length: "Length", short: "Short", long: "Full", clock: "Time per round", clocks: { 0: "No limit", 90: "1 min 30", 150: "2 min 30", 240: "4 min" },
    start: "Start", open: "Open the game", find: "Find players", soon: "Raking the sand", more: "More settings", noQuestion: "Your class has no exercises to play with here yet. Come back soon.",
  },
  lobby: { title: "Around the board", code: "Code to share", copy: "Copy", copied: "Copied", waitHost: "Whoever opened the game will start it.", teacher: "Your teacher will start the game.", starts: "Starts in", go: "Start the game", change: "Switch sides", count: (n) => `${n} player${pl(n)} here`, leave: "Leave", you: "You" },
  sides: ["Basalt side", "Chalk side"],
  count: ["The wind drops", "3", "2", "1", "Your turn"],
  play: {
    round: (a, b) => `Round ${a} of ${b}`, left: "Time", confirm: "Confirm this move", send: "Answer", answer: "Answer right and your stone is placed", judging: "Checking", ok: "Right", half: "Half right", ko: "Missed", seeRound: "See what happens", goOn: "Continue", wait: "Your move is ready. Waiting for the others.", ready: (a, b) => `${a} of ${b} ready`, out: "You are done. The others are finishing.", outSand: "Your hourglass is empty. Your stones stay, watch the end.", watch: "You are watching the game.", report: "What happened", quiet: "Nothing moved on the board.",
    leave: "Leave the game", leaveSure: "An arena fighter will take over, and your place is kept. Leave?", leaveSolo: "The game will stop here. To keep it, just take a break: it will wait for you.", stay: "Stay", yesLeave: "Leave", pause: "Take a break", relayed: "You were away: an arena fighter held your place. It is yours again.", cancelled: "This game was stopped.", you: "You", lost: "Connection lost. Trying again.", hurry: "Take time to read: a round without an answer takes nothing away.", signals: "Signals",
    signal: ["Well played", "I'm not sure", "Look at this cell", "I'll take this side", "Careful", "Thanks"], rule: "Read the rule again",
  },
  act: {
    tap: "Touch a glowing cell.", list: "Choose a cell from the list", none: "No cell chosen", cell: (k) => `Cell ${k}`, harder: "harder question", easier: "easier question", hidden: "hidden subject", score: "The board", pts: (n) => `${n} point${pl(n)}`, mates: (n) => `with ${n} other${pl(n)}`, goal: (n) => `First to ${n}`,
    worth: (n) => `worth ${n}`, clearings: (n) => (n ? `You hold ${n} clearing${pl(n)}.` : "Space two stones out to open a clearing."),
    alertMine: (n, k) => `${n} of your stones ${n === 1 ? "has" : "have"} only one way out, on ${k}.`, alertFoe: (n, k) => `Place on ${k} to capture ${n} stone${pl(n)}.`, catches: (n) => `captures ${n} stone${pl(n)}`, taken: (a, b) => `Stones captured: ${a} by your side, ${b} by theirs.`,
    steady: (n, m) => `Your stone, footing ${n} of ${m}. You will steady it.`, push: (n) => `Their stone, footing ${n}. You will push it.`, free: "free cell", onTop: "on the summit", held: (a, b, n) => `Summit: ${a} cell${pl(a)} for your side, ${b} for theirs, out of ${n}.`, moves: "The next summit is already marked on the hill.",
    peak: (c, v) => `Peak: give ${c} stones, it is worth ${v}.`, give: "The stones you give", given: (n, c) => `${n} of at least ${c}`, more: (n) => `You may add ${n} to beat another bid.`, auto: "Choose for me", clear: "Take them all back", peakFar: "Spread until you touch a peak to take it.",
    open: "Open", openHint: "The cell is yours. A gem is worth more.", probe: "Probe", probeHint: "Easier question. Your side learns what it hides.", probed: (gem) => (gem ? "probed: a gem" : "probed: no gem"), already: "That cell has already been probed.", gems: (n) => `${n} gem${pl(n)} still hidden.`,
    size: "Size of the build", piece: "Piece", sizes: ["One stone", "Two stones", "Three stones"], sizeHints: ["Plain question", "Harder", "The hardest"], turn: "Turn the piece", noFit: "It doesn't fit here: turn it or pick another cell.", sand: (t) => `You have ${t} of sand left.`, sandHint: "It runs as soon as the question shows.", left: (n) => `${n} in the bag`, stock: "Shared bag",
    gesture: "Your gesture", gestures: { poser: ["Place", "Takes a cell."], contrer: ["Parry", "Aims at the cell where the other will place."], relier: ["Link", "Takes two low neighbouring cells."] }, rest: "Resting: you just parried.", second: "Now pick the cell next to it.", lowOnly: (n) => `Only cells worth ${n} or less can be linked.`, veiled: "veiled value", duels: "The other duels", versus: (a, b) => `${a} against ${b}`,
    need: (n, free) => `it takes ${n}${free ? "" : " to win it back"}`, sent: (n) => `${n} already sent`, city: (n) => `city, worth ${n}`, cut: (n) => (n ? `${n} of your provinces ${n === 1 ? "is" : "are"} cut off from your capital and ${n === 1 ? "doesn't" : "don't"} count.` : "All your provinces are linked."),
    bridge: "Your bridge is open: place wherever you like.", powers: "The powers",
    todo: (n, r) => `${n} more block${pl(n)} to place, in ${r} round${pl(r)}.`, key: "keystone, pulls one more block along", tide: (n) => `The water rises after round ${n}.`, team: "Everyone builds the same gate.",
    joined: "Your two halves are joined.", apart: "Reach your ally's pavilion.", main: (n) => `Your largest territory: ${n} cell${pl(n)}.`,
    grade: (n, m) => `Old Socle plays at grade ${n} of ${m}.`, eyes: (k) => `He is looking at ${k}. One is a decoy.`, eye: (k) => `He wants cell ${k}.`, looked: "he is looking at it",
    guard: "Your province: you will guard it.", attack: (c) => `Rival province (${c}).`, guarded: "guarded, it takes two attacks", hand: "Offer your hand to", noHand: "Nobody", offered: "offers you a hand", bound: (n) => `treaty, ${n} more round${pl(n)}`, pactHint: "If they offer a hand back, a treaty binds you.",
    nextMove: "After this round", slide: { ligne: (n, d) => `Row ${n} slides to the ${d > 0 ? "right" : "left"}.`, colonne: (k, d) => `Column ${k} slides ${d > 0 ? "down" : "up"}.` }, spin: (k, n, d) => `The ${n} by ${n} square starting at ${k} turns to the ${d > 0 ? "right" : "left"}.`, lands: (k) => `your stone will end up on ${k}`, chain: (n) => `Your longest chain: ${n} stone${pl(n)}.`,
    leg: (a, b) => `Leg ${a} of ${b}`, double: (n) => `Last leg: points times ${n}.`, legs: "The legs",
  },
  words: { missed: "Missed, your stone stays sand", held: "No right answer: your side waits", clash: "Level: free cell", beaten: "Beaten to it", empty: "Empty", next: "Next", hidden: "Hidden", summit: "Summit", master: "Socle", hesitates: "He hesitates", seen: "Good eye", joined: "Joined!", treaty: "Treaty?", cut: "Cut off:", tide: "Tide: round", bridge: "Bridge open: place anywhere", chain: "Chain of", last: "Last leg" },
  end: {
    win: "The board is yours", winTeam: "The board is yours, together", lose: "The wind takes this one", draw: "All level", xp: (n) => `${n} XP`, merit: (n) => `${n} footing`, rankUp: (r) => `New rank: ${r}`, review: "What you practised", right: (a, b) => `${a} right out of ${b}`, lesson: "See the lesson again", again: "Play again", other: "Another board", table: "The ranking", points: "points", loseNote: "A lost game still pays: what you reviewed stays with you.", rest: "You have been playing for a good while. A break helps you remember what you just learnt.",
  },
};
