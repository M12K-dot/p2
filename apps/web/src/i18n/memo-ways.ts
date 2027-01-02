/** Textes des cinq activités du Carnet mémo. Même règle que messages.ts : l'anglais fournit les mêmes clés. */
const s = (n: number, one: string, many: string) => (n > 1 ? many : one);
const pl = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const waysFr = {
  go: { tester: "Prendre une feuille", espacer: "Ouvrir mon calendrier", melanger: "Mélanger trois leçons", expliquer: "Expliquer une leçon", chemin: "Prendre le chemin" },
  short: { tester: "Feuille blanche", expliquer: "Expliquer", chemin: "Chemin" },
  doneToday: "Faite aujourd'hui", doneYesterday: "Faite hier", doneAgo: (d: number) => `Faite il y a ${d} jours`, noScreen: "Sans écran :",
  back: "← Carnet mémo", empty: "Cette activité s'ouvrira quand les leçons de ta classe seront publiées.",
  choose: "Choisis une leçon", dueTag: "à revoir", cards: (n: number) => `${n} carte${s(n, "", "s")}`,
  why: { due: "Proposée parce que tes exercices disent qu'il est temps de la revoir.", weak: (p: number) => `Proposée parce que c'est ta leçon la plus fragile (${p} %).`, first: "Proposée parce que c'est la première de ton programme.", mine: "C'est toi qui l'as choisie." },
  had: "Je l'avais", missed: "Oublié", finish: "Terminer", again: "Recommencer", other: "Une autre leçon", toBook: "Retour au carnet",
  helps: "Pour ne plus l'oublier", comesBack: (d: number): string => (d <= 0 ? "Les cartes ratées reviennent aujourd'hui." : d === 1 ? "Cette leçon revient demain." : `Cette leçon revient dans ${d} jours.`),
  device: "Ton travail est rangé sur cet appareil, avec tes cartes.", wait: "Ouverture de tes cartes…", failed: "L'activité n'a pas pu s'ouvrir. Réessaie dans un instant.",
  tester: {
    intro: "Tu écris tout ce que tu sais d'une leçon sans rien regarder. Ensuite seulement, tu ouvres la leçon et tu comptes ce qui manquait.",
    ask: "Écris tout ce dont tu te souviens", hint: "Règles, formules, exemples, dans le désordre. Rien ne sera noté.", placeholder: "Je me souviens que…", sheet: "Ta feuille blanche",
    paper: "J'écris sur une vraie feuille", typed: "J'écris ici", paperText: "Ferme ton cahier, prends une feuille et écris tout ce que tu sais. Reviens ici quand tu bloques.",
    open: "Ouvrir la leçon", compare: "Compare avec ta feuille", compareText: (n: number) => `Voici les ${n} choses à savoir par cœur. Pour chacune, l'avais-tu écrite ?`, seen: "repéré dans ta feuille",
    result: (ok: number, n: number) => `${ok} sur ${n} retrouvée${s(ok, "", "s")} sans regarder`, before: (ok: number, n: number) => `La dernière fois : ${ok} sur ${n}.`,
    perfect: "Tu avais tout. Reviens dans quelques jours vérifier que ça tient.", gaps: (n: number) => `Il te manquait ${n} carte${s(n, "", "s")}. Retrouve-${n > 1 ? "les" : "la"} maintenant, tant que c'est frais.`, fill: "Combler les trous", left: (n: number) => `Encore ${n} à trier`,
  },
  espacer: {
    intro: "Chaque leçon que tu ajoutes revient demain, puis après trois jours, une semaine et trois semaines. Le calendrier te dit quoi revoir, et quand.",
    today: "Aujourd'hui", nothing: "Rien à revoir aujourd'hui. Ajoute une leçon pour lancer son calendrier.", rest: "Rien à revoir aujourd'hui : tes leçons sont en route.",
    review: "Revoir", week: "Les jours qui viennent", later: "Plus tard", tomorrow: "Demain", none: "Repos", add: "Ajouter une leçon", addText: "Le premier passage se fait maintenant. Le calendrier s'occupe de la suite.", addGo: "Premier passage",
    lateServer: "à revoir d'après tes exercices", all: "Toutes tes leçons sont déjà dans le calendrier.",
    steps: ["Aujourd'hui", "Demain", "3 jours", "7 jours", "21 jours"], stepsAria: "Le rythme d'une carte sue",
  },
  melanger: {
    intro: "Six exercices de trois leçons différentes, jamais deux pareils de suite. Avant de calculer, tu dis de quelle leçon il s'agit.",
    pick: "Les trois leçons à mélanger", pickText: "Touche une leçon pour l'enlever ou l'ajouter.", need: "Choisis trois leçons.", needTwo: "Il faut au moins deux leçons publiées pour pouvoir mélanger.", start: "Commencer", loading: "Préparation…",
    count: (i: number, n: number) => `Exercice ${i} sur ${n}`, which: "De quelle leçon vient cet exercice ?", yes: "Oui, c'est bien ça.", no: (x: string) => `Non : c'est « ${x} ».`, solve: "À toi de résoudre.",
    submit: "Valider", checking: "Correction…", nextEx: "Exercice suivant", see: "Voir le bilan", fill: "Complète ta réponse avant de valider.", unreadable: "Réponse non comptée : corrige l'écriture et valide à nouveau.", network: "Pas de réseau : ta réponse est gardée ici, valide à nouveau quand la connexion revient.",
    result: (ok: number, n: number) => `${ok} exercice${s(ok, "", "s")} juste${s(ok, "", "s")} sur ${n}`, spotted: (ok: number, n: number) => `Tu as reconnu la bonne leçon ${ok} fois sur ${n}.`, byLesson: "Leçon par leçon", tip: "Reconnaître la leçon compte autant que calculer : le jour de l'examen, personne ne te dit laquelle utiliser.",
    quota: "Chaque réponse corrigée compte comme une activité, comme dans les leçons.", newMix: "Un autre mélange",
  },
  expliquer: {
    intro: "Tu expliques une leçon à voix haute pendant une minute, comme si tu étais le prof. L'endroit où tu bloques est celui qu'il faut revoir.",
    who: "À qui expliques-tu ?", audience: [{ name: "Un petit frère, une petite sœur", rule: "Aucun mot compliqué. Prends un exemple avec des objets de la maison." }, { name: "Une amie, un ami de classe", rule: "Donne la règle, puis un exemple avec des nombres." }, { name: "Le mur", rule: "Debout, à voix haute, comme au tableau. Il ne t'interrompra pas." }],
    start: "Je commence à parler", points: "Parle de tout ça", pointsText: "Touche un point quand tu bloques : la réponse s'ouvre, et tu continues.", stuck: "Je bloque", stuckOn: "Tu as bloqué ici",
    minute: "La minute est passée. Termine ta phrase, rien ne presse.", left: (n: number) => `${n} seconde${s(n, "", "s")}`, end: "J'ai fini d'expliquer", check: "As-tu bien dit tout ça ?", checkText: "Écoute-toi honnêtement : ce que tu n'as pas dit sera reproposé.", said: "Je l'ai dit", notSaid: "Pas dit",
    result: (ok: number, n: number) => `${ok} point${s(ok, "", "s")} expliqué${s(ok, "", "s")} sur ${n}`, perfect: "Tu pourrais la donner au tableau.", again: "Explique-le maintenant avec ces aides, puis recommence.", second: "Expliquer une deuxième fois",
  },
  chemin: {
    intro: "Tu poses chaque étape à un endroit de ton trajet. Pour la retrouver, tu refais le chemin dans ta tête.",
    places: ["La porte de la maison", "Le carrefour", "La boutique", "Le grand arbre", "Le portail de l'école"], mine: "Mets tes vrais endroits", mineText: "Plus l'endroit est à toi, mieux ça tient. Garde-les dans l'ordre où tu passes devant.", place: (n: number) => `Endroit ${n}`, start: "Poser les étapes",
    put: (p: string) => `Imagine cette étape posée ici : ${p}`, putText: "Fais une image bizarre ou drôle : écrite en géant sur le mur, criée par quelqu'un, peinte sur un taxi.", placed: "C'est posé",
    walk: "Refais le chemin", walkAsk: (p: string) => `Tu arrives ici : ${p}. Qu'est-ce que tu y as posé ?`, look: "Regarder", 
    order: "Sans les images", orderSteps: "Même méthode, nouveaux nombres. Touche les lignes dans l'ordre du chemin.", orderCards: "Touche ce que tu as posé à chaque endroit, dans l'ordre du chemin.", wrong: "Pas encore : pense à ce qui vient juste avant.", here: (p: string) => `Endroit : ${p}`,
    result: (ok: number, n: number) => `${ok} étape${s(ok, "", "s")} retrouvée${s(ok, "", "s")} sur ${n}`, clean: "Et l'ordre est venu sans une erreur.", slips: (n: number) => `${n} erreur${s(n, "", "s")} d'ordre en chemin : refais le trajet ce soir dans ta tête.`, tomorrow: "Demain matin, en vrai : retrouve chaque étape en passant devant.", method: "La méthode",
  },
};
export type WayMessages = typeof waysFr;

export const waysEn: WayMessages = {
  go: { tester: "Take a blank page", espacer: "Open my calendar", melanger: "Mix three lessons", expliquer: "Explain a lesson", chemin: "Take the road" },
  short: { tester: "Blank page", expliquer: "Explain", chemin: "Road" },
  doneToday: "Done today", doneYesterday: "Done yesterday", doneAgo: (d) => `Done ${d} days ago`, noScreen: "Without a screen:",
  back: "← Memo book", empty: "This activity will open once the lessons for your class are published.",
  choose: "Choose a lesson", dueTag: "due", cards: (n) => `${n} ${pl(n, "card", "cards")}`,
  why: { due: "Suggested because your exercises say it is time to review it.", weak: (p) => `Suggested because it is your weakest lesson (${p}%).`, first: "Suggested because it comes first in your programme.", mine: "You chose this one." },
  had: "I had it", missed: "Forgot it", finish: "Finish", again: "Start again", other: "Another lesson", toBook: "Back to the memo book",
  helps: "So you don't forget it again", comesBack: (d) => (d <= 0 ? "The cards you missed come back today." : d === 1 ? "This lesson comes back tomorrow." : `This lesson comes back in ${d} days.`),
  device: "Your work is kept on this device, with your cards.", wait: "Opening your cards…", failed: "The activity could not open. Try again in a moment.",
  tester: {
    intro: "Write everything you know about a lesson without looking. Only then do you open the lesson and count what was missing.",
    ask: "Write down everything you remember", hint: "Rules, formulas, examples, in any order. Nothing is marked.", placeholder: "I remember that…", sheet: "Your blank page",
    paper: "I'll write on real paper", typed: "I'll write here", paperText: "Close your book, take a sheet of paper and write all you know. Come back here when you get stuck.",
    open: "Open the lesson", compare: "Compare with your page", compareText: (n) => `Here are the ${n} things to know by heart. Had you written each one?`, seen: "spotted on your page",
    result: (ok, n) => `${ok} out of ${n} remembered without looking`, before: (ok, n) => `Last time: ${ok} out of ${n}.`,
    perfect: "You had everything. Come back in a few days to check it still holds.", gaps: (n) => `You were missing ${n} ${pl(n, "card", "cards")}. Recall ${pl(n, "it", "them")} now, while it is fresh.`, fill: "Fill the gaps", left: (n) => `${n} still to sort`,
  },
  espacer: {
    intro: "Every lesson you add comes back tomorrow, then after three days, a week and three weeks. The calendar tells you what to review, and when.",
    today: "Today", nothing: "Nothing to review today. Add a lesson to start its calendar.", rest: "Nothing to review today: your lessons are on their way.",
    review: "Review", week: "The days ahead", later: "Later", tomorrow: "Tomorrow", none: "Rest", add: "Add a lesson", addText: "You go through it once now. The calendar takes care of the rest.", addGo: "First go",
    lateServer: "due, going by your exercises", all: "All your lessons are already on the calendar.",
    steps: ["Today", "Tomorrow", "3 days", "7 days", "21 days"], stepsAria: "The rhythm of a card you know",
  },
  melanger: {
    intro: "Six exercises from three different lessons, never two alike in a row. Before you work it out, you say which lesson it comes from.",
    pick: "The three lessons to mix", pickText: "Tap a lesson to remove it or add it.", need: "Choose three lessons.", needTwo: "At least two published lessons are needed to mix.", start: "Start", loading: "Getting ready…",
    count: (i, n) => `Exercise ${i} of ${n}`, which: "Which lesson does this exercise come from?", yes: "Yes, that's the one.", no: (x) => `No: it is "${x}".`, solve: "Now solve it.",
    submit: "Submit", checking: "Checking…", nextEx: "Next exercise", see: "See the summary", fill: "Complete your answer before you submit.", unreadable: "This answer is not counted: fix how it is written and submit again.", network: "No network: your answer is kept here, submit again when the connection is back.",
    result: (ok, n) => `${ok} ${pl(ok, "exercise", "exercises")} right out of ${n}`, spotted: (ok, n) => `You recognised the right lesson ${ok} ${pl(ok, "time", "times")} out of ${n}.`, byLesson: "Lesson by lesson", tip: "Recognising the lesson matters as much as the working: on exam day, nobody tells you which one to use.",
    quota: "Each marked answer counts as one activity, as in the lessons.", newMix: "Another mix",
  },
  expliquer: {
    intro: "Explain a lesson out loud for one minute, as if you were the teacher. The place where you get stuck is the one to review.",
    who: "Who are you explaining to?", audience: [{ name: "A little brother or sister", rule: "No difficult words. Use an example with things from around the house." }, { name: "A friend from class", rule: "Give the rule, then an example with numbers." }, { name: "The wall", rule: "Standing up, out loud, as if at the board. It won't interrupt you." }],
    start: "I'm starting to speak", points: "Talk about all of this", pointsText: "Tap a point when you get stuck: the answer opens, and you carry on.", stuck: "I'm stuck", stuckOn: "You got stuck here",
    minute: "The minute is up. Finish your sentence, there is no rush.", left: (n) => `${n} ${pl(n, "second", "seconds")}`, end: "I've finished explaining", check: "Did you say all of this?", checkText: "Be honest with yourself: what you left out will come back.", said: "I said it", notSaid: "Left out",
    result: (ok, n) => `${ok} ${pl(ok, "point", "points")} explained out of ${n}`, perfect: "You could teach it at the board.", again: "Explain it now with this help, then start again.", second: "Explain it a second time",
  },
  chemin: {
    intro: "Put each step somewhere on your way to school. To find it again, walk the road in your head.",
    places: ["The front door", "The junction", "The shop", "The big tree", "The school gate"], mine: "Use your real places", mineText: "The more a place is yours, the better it works. Keep them in the order you pass them.", place: (n) => `Place ${n}`, start: "Place the steps",
    put: (p) => `Picture this step here: ${p}`, putText: "Make the picture strange or funny: written huge on the wall, shouted by someone, painted on a taxi.", placed: "It's there",
    walk: "Walk the road again", walkAsk: (p) => `You arrive here: ${p}. What did you put there?`, look: "Look", 
    order: "Without the pictures", orderSteps: "Same method, new numbers. Tap the lines in the order of the road.", orderCards: "Tap what you put at each place, in the order of the road.", wrong: "Not yet: think about what comes just before.", here: (p) => `Place: ${p}`,
    result: (ok, n) => `${ok} ${pl(ok, "step", "steps")} found out of ${n}`, clean: "And the order came without a single mistake.", slips: (n) => `${n} ${pl(n, "slip", "slips")} in the order: walk the road again in your head tonight.`, tomorrow: "Tomorrow morning, for real: find each step as you walk past.", method: "The method",
  },
};
