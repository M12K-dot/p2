/**
 * Textes de La Loi des Barrières, partie rapide et campagne. L'anglais fournit les mêmes clés.
 * Ils entrent dans ceux de L'Académie sous `loi`.
 */
import { campagneEn, campagneFr } from "./univers-barrieres-campagne";

const s = (n: number, one = "", many = "s") => (n > 1 ? many : one);
const pl = (n: number, one = "", many = "s") => (n === 1 ? one : many);
type P2 = Record<string, readonly [string, string]>;
type P3 = Record<string, readonly [string, string, string]>;

export const barrieresFr = {
  campagne: campagneFr,
  /** Nom court, nom entier, ce qu'on y voit. */
  colonies: {
    marche: ["Marché", "Marché des Cordes", "Des étals pendus entre deux mâts, et des lampes à tous les étages."], racines: ["Racines", "Cité des Racines", "Des racines plus hautes que des maisons, et des lueurs dessous."], port: ["Port", "Port aux Pilotis", "Une ville les pieds dans l'eau, où tout s'échange."],
    gare: ["Gare", "Gare sans Trains", "Une grande verrière, une horloge arrêtée, des rails qui fuient."], toits: ["Toits", "Mer de Toits", "On circule par les toits, entre les cordes à linge."], cratere: ["Cratère", "Cratère de Verre", "Un trou dans la nuit, hérissé d'éclats."],
    salines: ["Salines", "Salines du Miroir", "Du sel, une flaque, et tout le ciel dedans."], observatoire: ["Étoiles", "Observatoire", "Une coupole ouverte sur les constellations."], jardin: ["Jardin", "Jardin Géant", "Des fleurs plus hautes que des cases."], forge: ["Forge", "Forge Rouge", "Des cheminées, des braises, du métal qui chante."],
  } as P3,
  profils: {
    gardien: ["Gardien", "Tu perds moitié moins en duel."], chasseur: ["Chasseur", "Deux points de plus par duel gagné."], eclaireur: ["Éclaireur", "Tu vois les pièges, et tu n'y tombes pas."],
    negociateur: ["Négociateur", "Tes lois coûtent 20 points de moins."], batisseur: ["Bâtisseur", "Ta marque compte double sur une colonie."], erudit: ["Érudit", "Un quart de plus en mosaïque et sous condition."],
  } as P2,
  actes: {
    mission: ["Mission", "Une question de la colonie, sans risque."], duel: ["Duel", "Le plus juste l'emporte et gagne ce que vaut l'autre. Le vaincu n'en perd que la moitié."], equipe: ["Duel d'équipe", "Avec tes alliés d'ici, contre la même personne."],
    territoire: ["Territoire", "Tu poses ta marque. Qui tient une colonie gagne des points à chaque manche."], defense: ["Défense", "Question plus dure. Si tu réussis, aucun duel ne t'atteint."], capture: ["Prendre l'éclat", "Il rapporte à chaque manche, mais se perd en duel."],
    mosaique: ["Mosaïque", "N'importe quelle matière, et mieux payé."], survie: ["Survie", "Chaque réussite de suite gonfle ta cagnotte. Une erreur recommence la série, mais ta cagnotte reste. Fais autre chose pour l'encaisser."], embuscade: ["Embuscade", "Un piège caché ici. Le prochain qui attaque ou qui arrive te rapporte des points."],
    conditions: ["Sous condition", "Tu t'imposes une contrainte, et tu gagnes plus."], aller: ["Passer la barrière", "Question facile. Si tu réussis, tu changes de colonie."],
  } as P2,
  handicaps: { "sans-indice": ["Sans indice", "Un quart de plus, si tu n'ouvres aucun indice."], "plus-dur": ["Plus dur", "Moitié de plus, question plus difficile."], "les-deux": ["Les deux", "Gain doublé : question plus difficile, et aucun indice."] } as P2,
  /** Nom, effet, conséquence. */
  lois: {
    transfert: ["Droit de don", "Chacun peut donner des points à quelqu'un, une fois par manche.", "Le classement peut changer sans un seul duel."], passage: ["Nouvelle rue", "Une rue s'ouvre entre deux colonies.", "On s'y rend sans détour, tes rivaux aussi."],
    pacte: ["Pacte", "Quand un allié gagne, les autres touchent une part en plus.", "Les alliances montent plus vite que les solitaires."], registre: ["Registre ouvert", "Les points de tout le monde se voient, partout.", "Plus personne ne se cache, toi non plus."],
    mission: ["Appel aux missions", "Les missions d'une colonie rapportent moitié plus.", "La colonie va se remplir."], seuil: ["Seuil", "Il faut un certain nombre de points pour entrer dans une colonie.", "Ceux du bas du classement restent dehors."],
    epreuves: ["Épreuve ouverte", "Un affrontement fermé devient permis.", "Il est ouvert à tous."], treve: ["Trêve", "Aucun duel dans une colonie.", "Un refuge, pour toi comme pour les autres."], prime: ["Prime", "Battre la personne en tête rapporte le double.", "Tout le monde va la chercher."],
    victoire: ["Autre victoire", "Une seconde façon de gagner, en plus des points.", "Des gens gagneront sans être en tête."],
  } as P3,
  victoires: { territoires: ["Par les colonies", "Le camp qui tient le plus de colonies gagne aussi."], alliance: ["Par l'alliance", "L'alliance avec le plus de points gagne aussi."], savoir: ["Par le savoir", "Qui a réussi dans le plus de matières gagne aussi."] } as P2,
  evenements: {
    eclipse: ["Éclipse", "Les duels gagnés rapportent moitié plus."], maree: ["Marée", "La colonie ferme. Ses habitants sont portés chez le voisin."], chasse: ["Grande chasse", "Battre la personne en tête rapporte le double."],
    calme: ["Grand calme", "Aucun duel, nulle part."], offrande: ["Offrande", "La première mission réussie dans la colonie rapporte 15 points de plus."],
  } as P2,
  objectifs: {
    voyageur: ["Voyageur", "Passe par trois colonies."], "touche-a-tout": ["Touche-à-tout", "Gagne trois sortes d'affrontement."], fidele: ["Fidèle", "Sois dans une alliance, sans jamais la rompre."],
    invaincu: ["Invaincu", "Joue au moins deux duels sans en perdre."], legislateur: ["Législateur", "Écris une loi."], polymathe: ["Polymathe", "Réussis dans quatre matières."],
  } as P2,
  ui: {
    tabs: ["Agir", "Accords", "Lois"] as readonly string[], here: "Ici", foes: "Défier", nobody: "Personne à défier ici.", calm: "Trêve : aucun duel ici.", team: "Avec mes alliés", go: "Ailleurs", need: (n: number) => `Il faut ${n} points`, closed: "Fermée", far: "Pas de rue", people: (n: number) => (n ? `${n} joueur${s(n)}` : "Vide"),
    level: ["", "Facile", "Moyen", "Difficile"] as readonly string[], worth: (n: number) => `Vaut ${n}`, unseen: "Points cachés", secret: "Objectif secret", done: "Atteint", purse: (n: number) => `Cagnotte ${n}`, which: "Quelle contrainte ?", held: (x: string) => `Tenue par ${x}`, heldBy: "Tenue par une alliance", mine: "Tenue par ton camp",
    next: (x: string) => `Bientôt : ${x}`, with: "En même temps", remove: "Retirer", other: "Choisir une autre loi", needAct: "Choisis aussi ton action dans Agir : une manche porte toujours une action.", you: "toi",
    offers: "On te propose une alliance", accept: "Accepter", accepted: "Accepté", invite: "Proposer une alliance", waiting: "Proposé", ally: "Ton alliance", noAlly: "Tu es seul. À plusieurs, on se protège des duels entre alliés, et on peut attaquer ensemble.", full: "Ton alliance est complète.", break: "Quitter l'alliance", breakHint: (n: number) => `Tu perds ${n} points. Tu peux défier un ancien allié dans la même manche.`, free: "Sans question : l'accord part avec ton action.",
    give: "Donner des points", to: "À qui ?", inForce: "Lois en vigueur", noLaw: "Aucune loi pour l'instant. À 100 points, tu peux écrire la première.", write: "Écrire une loi", budget: (n: number) => `Tu peux dépenser ${n} point${s(n)}. Ton rang ne baisse pas.`, by: (x: string) => `Écrite par ${x}`, left: (n: number) => `encore ${n} manche${s(n)}`, forever: "jusqu'à la fin", cost: (n: number) => `${n} points`,
    where: "Quelle colonie ?", from: "Entre", and: "Et", most: "Au plus", entry: "Points pour entrer", clash: "Quel affrontement ?", how: "Comment gagner ?", effect: "Effet", then: "Conséquence", openAll: "Tous les affrontements sont déjà ouverts.",
  },
  ev: {
    rupture: "{a} quitte son alliance", trahison: "{a} rompt avec {b}, puis attaque", alliance: "{a} et {b} s'allient", invite: "{a} propose une alliance à {b}", "loi-refusee": "La loi de {a} arrive trop tard : {x}", loi: "{a} écrit une loi : {x}", don: "{a} donne {n} points à {b}", embuscade: "{b} tombe dans le piège de {a} : {n}",
    encaisse: "{a} encaisse sa cagnotte : {n}", absent: "{b} n'a pas répondu à {a}", melee: "{b} est déjà assailli, {a} ne fait que passer", pare: "{a} tient sa défense contre {b}", egalite: "{a} et {b} à égalité", duel: "{a} bat {b} en duel : {n}", "duel-equipe": "{a} et ses alliés battent {b} : {n}", "relique-volee": "{a} prend l'éclat de {b}",
    conditions: "{a} tient sa contrainte : {n}", "conditions-ratees": "{a} n'a pas tenu sa contrainte", survit: "{a} tient encore, cagnotte à {n}", chute: "{a} rate, sa cagnotte reste à {n}", rate: "{a} n'y arrive pas", offrande: "{a} reçoit l'offrande : {n}", mission: "{a} réussit une mission : {n}", territoire: "{a} marque son territoire : {t}", defense: "{a} se met à l'abri : {n}", mosaique: "{a} réussit la mosaïque : {n}",
    piege: "Piège posé : {t}", capture: "{a} prend l'éclat : {t}", "trop-tard": "{a} arrive trop tard pour l'éclat", barriere: "La barrière repousse {a} : {t}", franchit: "{a} passe la barrière : {t}", tenue: "Une colonie change de mains : {t}", objectif: "{a} atteint son objectif secret : {n}", levee: "Les barrières se lèvent", "loi-finie": "Une loi prend fin : {x}", evenement: "{x}", emporte: "La marée porte {a} ailleurs : {t}",
  } as Record<string, string>,
};
export const barrieresEn: typeof barrieresFr = {
  campagne: campagneEn,
  colonies: {
    marche: ["Market", "Rope Market", "Stalls hanging between two masts, and lamps on every floor."], racines: ["Roots", "City of Roots", "Roots taller than houses, with a glow underneath."], port: ["Harbour", "Stilt Harbour", "A town with its feet in the water, where everything is traded."],
    gare: ["Station", "Station without Trains", "A great glass roof, a stopped clock, rails running away."], toits: ["Roofs", "Sea of Roofs", "You get around over the roofs, between the washing lines."], cratere: ["Crater", "Glass Crater", "A hole in the night, bristling with shards."],
    salines: ["Salt pans", "Mirror Salt Pans", "Salt, one pool, and the whole sky in it."], observatoire: ["Stars", "Observatory", "A dome open to the constellations."], jardin: ["Garden", "Giant Garden", "Flowers taller than huts."], forge: ["Forge", "Red Forge", "Chimneys, embers, singing metal."],
  },
  profils: {
    gardien: ["Guardian", "You lose half as much in duels."], chasseur: ["Hunter", "Two extra points for each duel won."], eclaireur: ["Scout", "You see traps, and never fall into them."],
    negociateur: ["Negotiator", "Your laws cost 20 points less."], batisseur: ["Builder", "Your mark counts double on a colony."], erudit: ["Scholar", "A quarter more for mosaics and conditions."],
  },
  actes: {
    mission: ["Mission", "A question from the colony, without risk."], duel: ["Duel", "The more accurate answer wins what the other is worth. The loser only drops half of it."], equipe: ["Team duel", "With your allies here, against the same person."],
    territoire: ["Territory", "You leave your mark. Whoever holds a colony earns points every round."], defense: ["Defence", "Harder question. If you succeed, no duel can reach you."], capture: ["Take the shard", "It pays every round, but can be lost in a duel."],
    mosaique: ["Mosaic", "Any subject at all, and better paid."], survie: ["Survival", "Each success in a row fills your purse. A mistake starts the streak again, but your purse stays. Do something else to cash in."], embuscade: ["Ambush", "A trap hidden here. The next one who attacks or arrives earns you points."],
    conditions: ["With a condition", "You take on a constraint, and you earn more."], aller: ["Cross the barrier", "Easy question. If you succeed, you change colony."],
  },
  handicaps: { "sans-indice": ["No hints", "A quarter more, if you open no hint."], "plus-dur": ["Harder", "Half as much again, harder question."], "les-deux": ["Both", "Double gain: harder question, and no hint."] },
  lois: {
    transfert: ["Right to give", "Anyone can give points to someone, once a round.", "The ranking can change without a single duel."], passage: ["New street", "A street opens between two colonies.", "It is a short cut, for your rivals too."],
    pacte: ["Pact", "When an ally earns points, the others get an extra share.", "Alliances climb faster than loners."], registre: ["Open ledger", "Everyone's points can be seen, everywhere.", "Nobody can hide any more, not even you."],
    mission: ["Call for missions", "Missions in one colony pay half as much again.", "That colony will fill up."], seuil: ["Threshold", "You need a number of points to enter a colony.", "Those at the bottom stay outside."],
    epreuves: ["Open trial", "A closed kind of clash becomes allowed.", "It is open to everyone."], treve: ["Truce", "No duels in one colony.", "A refuge, for you and for the others."], prime: ["Bounty", "Beating whoever is in the lead pays double.", "Everyone will go after them."],
    victoire: ["Another victory", "A second way to win, besides points.", "People will win without being in the lead."],
  },
  victoires: { territoires: ["By colonies", "The camp holding the most colonies wins too."], alliance: ["By alliance", "The alliance with the most points wins too."], savoir: ["By knowledge", "Whoever succeeded in the most subjects wins too."] },
  evenements: {
    eclipse: ["Eclipse", "Duels won pay half as much again."], maree: ["Tide", "The colony closes. Its people are carried next door."], chasse: ["Great hunt", "Beating whoever is in the lead pays double."],
    calme: ["Great calm", "No duels, anywhere."], offrande: ["Offering", "The first mission completed in the colony pays 15 extra points."],
  },
  objectifs: {
    voyageur: ["Traveller", "Go through three colonies."], "touche-a-tout": ["All-rounder", "Win three kinds of clash."], fidele: ["Loyal", "Be in an alliance, and never break it."],
    invaincu: ["Unbeaten", "Play at least two duels without losing one."], legislateur: ["Lawmaker", "Write a law."], polymathe: ["Polymath", "Succeed in four subjects."],
  },
  ui: {
    tabs: ["Act", "Deals", "Laws"], here: "Here", foes: "Challenge", nobody: "Nobody to challenge here.", calm: "Truce: no duels here.", team: "With my allies", go: "Elsewhere", need: (n) => `Needs ${n} points`, closed: "Closed", far: "No street", people: (n) => (n ? `${n} player${pl(n)}` : "Empty"),
    level: ["", "Easy", "Medium", "Hard"], worth: (n) => `Worth ${n}`, unseen: "Points hidden", secret: "Secret goal", done: "Reached", purse: (n) => `Purse ${n}`, which: "Which constraint?", held: (x) => `Held by ${x}`, heldBy: "Held by an alliance", mine: "Held by your camp",
    next: (x) => `Coming: ${x}`, with: "At the same time", remove: "Remove", other: "Choose another law", needAct: "Pick your action under Act too: a round always has one.", you: "you",
    offers: "You are offered an alliance", accept: "Accept", accepted: "Accepted", invite: "Offer an alliance", waiting: "Offered", ally: "Your alliance", noAlly: "You are on your own. Allies can't duel each other, and can attack together.", full: "Your alliance is full.", break: "Leave the alliance", breakHint: (n) => `You lose ${n} points. You can challenge a former ally in the same round.`, free: "No question: the deal goes along with your action.",
    give: "Give points", to: "To whom?", inForce: "Laws in force", noLaw: "No law yet. At 100 points, you can write the first one.", write: "Write a law", budget: (n) => `You can spend ${n} point${pl(n)}. Your rank does not drop.`, by: (x) => `Written by ${x}`, left: (n) => `${n} more round${pl(n)}`, forever: "until the end", cost: (n) => `${n} points`,
    where: "Which colony?", from: "Between", and: "And", most: "At most", entry: "Points to enter", clash: "Which clash?", how: "How to win?", effect: "Effect", then: "Consequence", openAll: "Every clash is already open.",
  },
  ev: {
    rupture: "{a} leaves their alliance", trahison: "{a} breaks with {b}, then attacks", alliance: "{a} and {b} join forces", invite: "{a} offers {b} an alliance", "loi-refusee": "{a}'s law comes too late: {x}", loi: "{a} writes a law: {x}", don: "{a} gives {n} points to {b}", embuscade: "{b} falls into {a}'s trap: {n}",
    encaisse: "{a} cashes in their purse: {n}", absent: "{b} did not answer {a}", melee: "{b} is already surrounded, {a} only passes by", pare: "{a} holds their defence against {b}", egalite: "{a} and {b} tie", duel: "{a} beats {b} in a duel: {n}", "duel-equipe": "{a} and allies beat {b}: {n}", "relique-volee": "{a} takes {b}'s shard",
    conditions: "{a} keeps to their constraint: {n}", "conditions-ratees": "{a} did not keep to their constraint", survit: "{a} still stands, purse at {n}", chute: "{a} misses, the purse stays at {n}", rate: "{a} doesn't make it", offrande: "{a} receives the offering: {n}", mission: "{a} completes a mission: {n}", territoire: "{a} marks their territory: {t}", defense: "{a} takes cover: {n}", mosaique: "{a} completes the mosaic: {n}",
    piege: "Trap set: {t}", capture: "{a} takes the shard: {t}", "trop-tard": "{a} is too late for the shard", barriere: "The barrier pushes {a} back: {t}", franchit: "{a} crosses the barrier: {t}", tenue: "A colony changes hands: {t}", objectif: "{a} reaches their secret goal: {n}", levee: "The barriers lift", "loi-finie": "A law ends: {x}", evenement: "{x}", emporte: "The tide carries {a} elsewhere: {t}",
  },
};
