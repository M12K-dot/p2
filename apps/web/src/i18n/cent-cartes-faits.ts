/**
 * Ce qui arrive pendant une manche, en phrases. Trois façons de le dire : à moi, d'un autre, et d'un autre qui
 * m'atteint. {a} agit, {b} est atteint, {n} et {t} sont des nombres, {x} ce que dit une carte, {c} un lieu.
 * {n:carte:cartes} accorde le mot au nombre.
 */
export type Dit = string | readonly [moi: string, autre: string, surMoi?: string];
type Faits = Record<string, Record<string, Dit>>;
const rate = ["Raté. Rien ne part, et personne ne perd rien.", "{a} a raté sa réponse."] as const, missed = ["Missed. Nothing happens, and nobody loses anything.", "{a} missed."] as const;

export const faitsFr: Faits = {
  "la-carte-manquante": { rate, nommee: ["Tu as trouvé : {x}. {n:point:points} de plus pour toi.", "{a} a trouvé la carte envolée : +{n}."] },
  "la-memoire-eclair": { rate, ouvre: ["Tu ouvres {n:carte:cartes}. Tu en as {t} d'ouvertes.", "{a} ouvre {n:carte:cartes}."], "plateau-ouvert": ["Ton plateau est entièrement ouvert !", "{a} a ouvert tout son plateau."] },
  "le-signal": { rate, allume: ["Tu allumes {n:lanterne:lanternes}. Tu en as {t}.", "{a} allume {n:lanterne:lanternes}."], phare: ["Toutes tes lanternes brillent !", "{a} a allumé toutes ses lanternes."] },
  "le-duel-de-reflexes": { rate, prise: ["La carte est à toi : {x}. Ça t'en fait {n}.", "{a} prend la carte : {x}.", "{a} prend la carte : {x}. Ne la quitte pas des yeux."], "trop-tard": ["Tu avais juste aussi, mais {b} a touché avant toi.", "{a} avait juste aussi, un peu plus tard."] },
  "le-jeu-de-correspondance": { rate, toile: ["Ta toile est entière : +{n}.", "{a} réussit une toile entière : +{n}."], fils: ["Tu tends {t:fil juste:fils justes} : +{n}.", "{a} tend {t:fil juste:fils justes} : +{n}."], presque: ["Presque : ta toile n'est pas entière, et ici seule une toile entière compte.", "{a} n'a pas fini sa toile."] },
  "la-carte-interdite": { rate, cueille: ["Tu cueilles {t} cartes sans toucher le piège : +{n}.", "{a} cueille {t} cartes : +{n}."], piege: "La carte qui mentait : {x}." },
  "la-serie-incomplete": { rate, pose: ["Tes cartes font avancer la frise {c} de {n}.", "{a} fait avancer la frise {c} de {n}."], "frise-finie": "La frise {c} est finie !" },
  "le-memo-collectif": { rate, retient: ["Tu as retrouvé tes cartes, dans le coin {c}.", "{a} a retrouvé les cartes du coin {c}."], secteur: "Le coin {c} s'allume.", lampes: "{n:lampe:lampes} de plus. La salle en a {t}.", plein: "Tout le plateau s'allume ! La salle a {t} lampes." },
  "la-reconnaissance-sonore": { rate, entend: ["Tu as reconnu {t:carte:cartes} : +{n}.", "{a} reconnaît {t:carte:cartes} : +{n}."] },
  "le-classement-eclair": { rate, vif: ["Tu as été le plus rapide : {n:marche:marches} de plus.", "{a} a été le plus rapide : +{n}."], monte: ["Tu montes de {n:marche:marches}. Tu es à la marche {t}.", "{a} monte de {n:marche:marches}."], sommet: ["Tu es au sommet !", "{a} arrive au sommet."], presque: ["Presque : il fallait un rangement sans faute, et tu n'en étais pas loin.", "{a} n'a pas tout rangé."] },
  "la-bataille-des-cartes": { rate, assaut: ["Ta carte touche l'étendard {c} : −{n}. {x}.", "{a} touche l'étendard {c} : −{n}."], sue: ["Cette carte, tu la sais. Une nouvelle prend sa place.", "{a} sait une carte de plus."], etendard: "L'étendard {c} {camp} tombe !" },
  "la-carte-surprise": { rate, surprise: ["Ta carte, « {c} », te rapporte {n:point:points}.", "{a} marque {n:point:points} avec « {c} »."], cadeau: ["Ton cadeau : {b} reçoit {n:point:points}.", "{b} reçoit {n:point:points} de {a}.", "Cadeau pour toi : {n:point:points} de la part de {a}."] },
  "le-tournoi-de-memoire": { rate, plateau: ["Tu retrouves {t:carte:cartes} : +{n}.", "{a} retrouve {t:carte:cartes} : +{n}."], qualifie: ["Tu restes à la grande table !", "{a} reste à la grande table."], "repeche-table": ["Tu passes à la table des repêchés. Tu continues de jouer.", "{a} passe à la table des repêchés."], repeche: ["Tu es de retour à la grande table !", "{a} revient à la grande table."] },
  "le-champion-contre-tous": { rate, tient: ["Tu tiens ta couronne : +{n}.", "{a} tient sa couronne : +{n}."], entame: ["Ton coup porte : la garde baisse de {t}, et tu marques {n}.", "{a} fait baisser la garde de {t}."], couronne: ["La couronne est à toi !", "{a} prend la couronne.", "{a} prend ta couronne. Va la rechercher."] },
  "le-grand-karuta": { rate, rafle: ["Tu prends {n:carte:cartes} à la natte {c}.", "{a} prend {n:carte:cartes} à la natte {c}."], devance: ["Tu avais juste aussi, mais {b} a touché avant toi.", "{a} avait juste aussi, un peu plus tard."], "natte-vide": "La natte {c} est vide. {camp}" },
};
export const faitsEn: Faits = {
  "la-carte-manquante": { rate: missed, nommee: ["You found it: {x}. {n:point:points} more for you.", "{a} found the card that flew off: +{n}."] },
  "la-memoire-eclair": { rate: missed, ouvre: ["You open {n:card:cards}. You have {t} open.", "{a} opens {n:card:cards}."], "plateau-ouvert": ["Your whole board is open!", "{a} opened the whole board."] },
  "le-signal": { rate: missed, allume: ["You light {n:lantern:lanterns}. You have {t}.", "{a} lights {n:lantern:lanterns}."], phare: ["All your lanterns are lit!", "{a} lit every lantern."] },
  "le-duel-de-reflexes": { rate: missed, prise: ["The card is yours: {x}. That makes {n}.", "{a} takes the card: {x}.", "{a} takes the card: {x}. Keep your eyes open."], "trop-tard": ["You were right too, but {b} touched before you.", "{a} was right too, a little later."] },
  "le-jeu-de-correspondance": { rate: missed, toile: ["Your web is complete: +{n}.", "{a} completes a full web: +{n}."], fils: ["You stretch {t:right thread:right threads}: +{n}.", "{a} stretches {t:right thread:right threads}: +{n}."], presque: ["Almost: your web isn't full, and only full webs count here.", "{a} didn't finish the web."] },
  "la-carte-interdite": { rate: missed, cueille: ["You pick {t} cards without touching the trap: +{n}.", "{a} picks {t} cards: +{n}."], piege: "The card that was lying: {x}." },
  "la-serie-incomplete": { rate: missed, pose: ["Your cards move frieze {c} forward by {n}.", "{a} moves frieze {c} forward by {n}."], "frise-finie": "Frieze {c} is finished!" },
  "le-memo-collectif": { rate: missed, retient: ["You found your cards again, in corner {c}.", "{a} found the cards of corner {c}."], secteur: "Corner {c} lights up.", lampes: "{n:more lamp:more lamps}. The room has {t}.", plein: "The whole board lights up! The room has {t} lamps." },
  "la-reconnaissance-sonore": { rate: missed, entend: ["You recognised {t:card:cards}: +{n}.", "{a} recognises {t:card:cards}: +{n}."] },
  "le-classement-eclair": { rate: missed, vif: ["You were the fastest: {n:more step:more steps}.", "{a} was the fastest: +{n}."], monte: ["You climb {n:step:steps}. You are on step {t}.", "{a} climbs {n:step:steps}."], sommet: ["You are at the top!", "{a} reaches the top."], presque: ["Almost: it had to be a perfect sort, and you were close.", "{a} didn't sort everything."] },
  "la-bataille-des-cartes": { rate: missed, assaut: ["Your card hits banner {c}: −{n}. {x}.", "{a} hits banner {c}: −{n}."], sue: ["You know this card now. A new one takes its place.", "{a} knows one more card."], etendard: "Banner {c} {camp} falls!" },
  "la-carte-surprise": { rate: missed, surprise: ["Your card, “{c}”, earns you {n:point:points}.", "{a} scores {n:point:points} with “{c}”."], cadeau: ["Your gift: {b} gets {n:point:points}.", "{b} gets {n:point:points} from {a}.", "A gift for you: {n:point:points} from {a}."] },
  "le-tournoi-de-memoire": { rate: missed, plateau: ["You find {t:card:cards}: +{n}.", "{a} finds {t:card:cards}: +{n}."], qualifie: ["You stay at the main table!", "{a} stays at the main table."], "repeche-table": ["You move to the second-chance table. You keep playing.", "{a} moves to the second-chance table."], repeche: ["You are back at the main table!", "{a} is back at the main table."] },
  "le-champion-contre-tous": { rate: missed, tient: ["You hold your crown: +{n}.", "{a} holds the crown: +{n}."], entame: ["Your move lands: the guard drops by {t}, and you score {n}.", "{a} lowers the guard by {t}."], couronne: ["The crown is yours!", "{a} takes the crown.", "{a} takes your crown. Go and get it back."] },
  "le-grand-karuta": { rate: missed, rafle: ["You take {n:card:cards} at mat {c}.", "{a} takes {n:card:cards} at mat {c}."], devance: ["You were right too, but {b} touched before you.", "{a} was right too, a little later."], "natte-vide": "Mat {c} is empty. {camp}" },
};
