/** Textes des scènes en volume de La Sélection : ce qu'on invite à faire, et ce qui surgit sur le terrain. */
type Mots = { /** Titre quand rien n'est choisi, ce qu'on fait du doigt, mot du bouton. */ jeu: Record<string, readonly [string, string, string]>; /** `{n}` : un nombre ; `{+}` : « +n » s'il y en a un. D'abord `mode/sorte`, sinon `sorte`. */ says: Record<string, string>; ball: string; place: (x: number, y: number) => string; pot: string; less: string; more: string; who: string; question: string };

export const volumeFR: Mots = {
  jeu: {
    "premiere-selection": ["Prépare-toi", "Garde le doigt appuyé sur une posture.", "Prendre la posture"], "premiere-selection/balle": ["Tu tiens la balle", "Lance-la vers quelqu'un avant le gong.", "Lancer la balle"],
    "selection-des-100": ["Vise le mur", "Appuie, glisse sur le mur, puis relâche pour tirer.", "Tirer"],
    "match-3-contre-3/porteur": ["Le ballon est à toi", "Lance-le vers un partenaire.", "Jouer"], "match-3-contre-3/tir": ["Le but est ouvert", "Lance le ballon vers le but, ou refais une passe.", "Jouer"], "match-3-contre-3/appui": ["Montre-toi", "Lance-toi vers l'avant, ou appelle sur place.", "Partir"], "match-3-contre-3/defense": ["Défends", "Lance-toi sur un adversaire, ou reste au but.", "Défendre"],
    "duel-2-contre-2": ["Attaque ou soutien", "Lance le ballon vers leur totem, ou vers ton partenaire.", "Jouer"], "duel-2-contre-2/recrue": ["Choisis qui te rejoint", "Lance la main vers quelqu'un.", "Recruter"],
    "duel-des-egos/forte": ["Choisis ta matière forte", "Garde le doigt appuyé sur une tablette.", "Choisir"], "duel-des-egos/echange": ["Choisis une tablette", "Garde le doigt dessus : elle part vers l'autre.", "Imposer"], "duel-des-egos/dernier": ["Dernier échange", "Plus rien à préparer.", "Répondre"],
    "classement-des-egos": ["Saute sur une marche", "Appuie, glisse jusqu'à sa marche, puis relâche.", "Y aller"],
    "roi-contre-tous": ["À l'assaut", "Lance-toi vers le trône, ou prends de l'élan.", "Y aller"], "roi-contre-tous/roi": ["Le trône est à toi", "Garde la couronne, ou défie la file.", "Tenir"],
    "zone-des-repeches": ["Grimpe", "Lance-toi vers une prise, ou vers quelqu'un plus bas.", "Y aller"],
    "test-d-eveil": ["Choisis ta dalle", "Garde le doigt appuyé : ton saut se charge.", "Sauter"],
    "vol-de-talent": ["Attaque ou garde", "Fais glisser le ballon ou un médaillon, sur l'autre ou sur toi.", "Jouer"],
    "alliance-temporaire/pacte": ["Choisis ton allié", "Appuie, glisse jusqu'à sa main, puis relâche.", "Tendre la main"], "alliance-temporaire/match": ["Remplis le pot", "Fais glisser une braise dans le pot.", "Verser"], "alliance-temporaire/serment": ["Tiens parole, ou pas", "Glisse vers ton allié, ou vers le pot.", "Prêter serment"],
    "ligue-des-academies/choix": ["Choisis ta maison", "Lance-toi vers son étendard.", "Rejoindre"], "ligue-des-academies": ["À toi de jouer", "Lance le ballon vers leur étendard, le tien, ou ton style.", "Jouer"],
    "contrat-des-academies/vente": ["Choisis une recrue", "Appuie, glisse jusqu'à son estrade, puis relâche.", "Miser"], "contrat-des-academies": ["Aligne une recrue", "Appuie, glisse jusqu'à elle, puis relâche.", "Aligner"],
    "match-des-5-meilleurs/course": ["Choisis ton allure", "Frotte la marque que tu veux atteindre.", "Courir"], "match-des-5-meilleurs": ["Choisis ton ballon", "Frotte un ballon géant pour le pousser.", "Pousser"],
    "dernier-ego/sprint": ["Jusqu'où cours-tu ?", "Lance-toi vers une haie.", "Courir"], "dernier-ego/briques": ["Prends une brique", "Frotte-la pour la décoller.", "Arracher"], "dernier-ego/duel": ["Vise quelqu'un", "Lance le ballon sur ton rival.", "Attaquer"], "dernier-ego/silence": ["Le silence", "Garde le doigt appuyé sur une cible.", "Retenir ton souffle"], "dernier-ego/tir": ["Choisis ta cible", "Lance le ballon vers elle.", "Tirer"],
    "defi-du-genie": ["Attaque le masque", "Frotte une face pour la fendre, ou vise entre les yeux.", "Frapper"],
    revanche: ["Choisis un panneau", "Lance le ballon dessus.", "Tirer"],
  },
  says: {
    but: "But !", appuye: "Imparable !", arret: "Arrêté", contre: "Renvoyé !", stoppe: "Tu l'arrêtes !", encaisse: "But d'en face", rate: "Raté", absent: "Le tir n'est pas parti", gagne: "Gagné !", perdu: "Perdu", finale: "Finale",
    journee: "Journée {n}", passe: "Passe", paree: "Parée !", attrape: "Attrapée !", garde: "Bien gardé{+}", sorti: "Éliminé", "toi-sorti": "Tu sors", salle: "Salle {n}", niveau: "Niveau {n}", feu: "En feu !", touche: "Touché{+}", interception: "Interceptée", ouvert: "But ouvert !", recupere: "Récupéré",
    duo: "Ensemble !{+}", attaque: "Attaque{+}", recrute: "Recruté !", nombre: "{±}", rang: "Rang {n}", depasse: "Dépassé !", repousse: "Repoussé", percee: "Percée !", brise: "Brisé !", sacre: "Sur le trône !", couronne: "Couronne !", corde: "Corde lancée", cendre: "La cendre monte", repeche: "Repêché", porte: "Dehors !",
    monte: "{±}", envol: "Envol !{+}", eveil: "Éveil !", sommet: "Le soleil !", indice: "Avec un indice : non", ancre: "Ancré", technique: "Technique{+}", vole: "Volé !", nul: "Égalité", pacte: "Pacte !", sort: "Au sort", trahit: "Trahison !{+}", demasque: "Démasqué !", partage: "Parole tenue{+}", victoire: "Victoire !",
    signe: "Signé !", elite: "Les cinq", couloir: "Couloir pris !", rafle: "Rafle !", manche: "Match gagné !", parfait: "Parfait !{+}", gene: "Gêné", fissure: "Fissure !", perce: "En plein cœur !{+}", eclat: "Une pointe saute !", reprend: "Repris !{+}", retour: "Retour", muet: "Silence",
    "premiere-selection/garde": "Garde la balle", "duel-2-contre-2/gene": "Seul en soutien", "classement-des-egos/gene": "Trop tard", "alliance-temporaire/brise": "Le pot se brise", "contrat-des-academies/nombre": "{n}", "contrat-des-academies/absent": "L'offre ne part pas", "contrat-des-academies/perdu": "Battu",
    "match-des-5-meilleurs/toi-sorti": "Tu en es !", "match-des-5-meilleurs/gene": "Avec les autres", "dernier-ego/gene": "À deux dessus !", "dernier-ego/indice": "Presque", "dernier-ego/nul": "Personne", "defi-du-genie/nombre": "−{n}", "defi-du-genie/perce": "En plein cœur ! −{n}", "defi-du-genie/gene": "Elle se referme", "defi-du-genie/brise": "Le masque se brise !", "revanche/retour": "Ils reviennent", "revanche/parfait": "Sans faute !", "test-d-eveil/muet": "Ta limite : palier {n}", "ligue-des-academies/pacte": "Rejoint !", "vol-de-talent/garde": "Bien gardé{+}", "roi-contre-tous/touche": "La couronne cède !", "roi-contre-tous/repousse": "Le roi tient", "zone-des-repeches/gene": "Gêné",
  },
  ball: "Le ballon seul", place: (x, y) => `Colonne ${x}, rangée ${y}`, pot: "Le pot", less: "Un jeton de moins", more: "Un jeton de plus", who: "Vers qui", question: "La question",
};
export const volumeEN: Mots = {
  jeu: {
    "premiere-selection": ["Get ready", "Keep your finger on a stance.", "Take the stance"], "premiere-selection/balle": ["You hold the ball", "Throw it at someone before the gong.", "Throw the ball"],
    "selection-des-100": ["Aim at the wall", "Press, slide over the wall, then let go to shoot.", "Shoot"],
    "match-3-contre-3/porteur": ["The ball is yours", "Flick it to a teammate.", "Play"], "match-3-contre-3/tir": ["The goal is open", "Flick the ball at the goal, or pass again.", "Play"], "match-3-contre-3/appui": ["Show yourself", "Flick forward to run, or call where you are.", "Go"], "match-3-contre-3/defense": ["Defend", "Flick towards an opponent, or stay on your goal.", "Defend"],
    "duel-2-contre-2": ["Attack or support", "Flick the ball at their totem, or to your partner.", "Play"], "duel-2-contre-2/recrue": ["Choose who joins you", "Flick your hand towards someone.", "Recruit"],
    "duel-des-egos/forte": ["Choose your strong subject", "Keep your finger on a tablet.", "Choose"], "duel-des-egos/echange": ["Choose a tablet", "Keep your finger on it: it flies at the other player.", "Impose"], "duel-des-egos/dernier": ["Last exchange", "Nothing left to set up.", "Answer"],
    "classement-des-egos": ["Jump onto a step", "Press, slide to that step, then let go.", "Go"],
    "roi-contre-tous": ["Storm the throne", "Flick towards the throne, or build momentum.", "Go"], "roi-contre-tous/roi": ["The throne is yours", "Keep the crown, or defy the line.", "Hold"],
    "zone-des-repeches": ["Climb", "Flick towards a hold, or someone lower down.", "Go"],
    "test-d-eveil": ["Choose your slab", "Keep your finger down: your jump charges up.", "Jump"],
    "vol-de-talent": ["Attack or guard", "Drag the ball or a medallion, onto them or onto you.", "Play"],
    "alliance-temporaire/pacte": ["Choose your ally", "Press, slide to their hand, then let go.", "Offer your hand"], "alliance-temporaire/match": ["Fill the pot", "Drag an ember into the pot.", "Pour"], "alliance-temporaire/serment": ["Keep your word, or not", "Slide to your ally, or to the pot.", "Swear"],
    "ligue-des-academies/choix": ["Choose your house", "Flick towards its banner.", "Join"], "ligue-des-academies": ["Your move", "Flick the ball at their banner, yours, or your style.", "Play"],
    "contrat-des-academies/vente": ["Choose a recruit", "Press, slide to their stand, then let go.", "Bid"], "contrat-des-academies": ["Field a recruit", "Press, slide to them, then let go.", "Field"],
    "match-des-5-meilleurs/course": ["Choose your pace", "Rub the mark you want to reach.", "Run"], "match-des-5-meilleurs": ["Choose your ball", "Rub a giant ball to push it.", "Push"],
    "dernier-ego/sprint": ["How far will you run?", "Flick towards a hurdle.", "Run"], "dernier-ego/briques": ["Take a brick", "Rub it to work it loose.", "Pull"], "dernier-ego/duel": ["Aim at someone", "Flick the ball at your rival.", "Attack"], "dernier-ego/silence": ["Silence", "Keep your finger on a target.", "Hold your breath"], "dernier-ego/tir": ["Choose your target", "Flick the ball at it.", "Shoot"],
    "defi-du-genie": ["Attack the mask", "Rub a face to crack it, or aim between the eyes.", "Strike"],
    revanche: ["Choose a panel", "Flick the ball at it.", "Shoot"],
  },
  says: {
    but: "Goal!", appuye: "Unstoppable!", arret: "Saved", contre: "Sent back!", stoppe: "You save it!", encaisse: "They score", rate: "Missed", absent: "The shot never left", gagne: "You win!", perdu: "You lose", finale: "Final",
    journee: "Day {n}", passe: "Pass", paree: "Parried!", attrape: "Caught!", garde: "Well guarded{+}", sorti: "Out", "toi-sorti": "You're out", salle: "Room {n}", niveau: "Level {n}", feu: "On fire!", touche: "Hit{+}", interception: "Cut off", ouvert: "Goal open!", recupere: "Won back",
    duo: "Together!{+}", attaque: "Attack{+}", recrute: "Recruited!", nombre: "{±}", rang: "Rank {n}", depasse: "Overtaken!", repousse: "Pushed back", percee: "Pierced!", brise: "Broken!", sacre: "On the throne!", couronne: "Crown!", corde: "Rope thrown", cendre: "The ash rises", repeche: "Fished out", porte: "Out and free!",
    monte: "{±}", envol: "Flight!{+}", eveil: "Awake!", sommet: "The sun!", indice: "With a hint: no", ancre: "Anchored", technique: "Technique{+}", vole: "Stolen!", nul: "Tie", pacte: "Pact!", sort: "By lot", trahit: "Betrayal!{+}", demasque: "Unmasked!", partage: "Word kept{+}", victoire: "Victory!",
    signe: "Signed!", elite: "The five", couloir: "Lane taken!", rafle: "Sweep!", manche: "Match won!", parfait: "Perfect!{+}", gene: "Blocked", fissure: "Crack!", perce: "Right in the heart!{+}", eclat: "A point breaks off!", reprend: "Regained!{+}", retour: "Return", muet: "Silence",
    "premiere-selection/garde": "Keeps the ball", "duel-2-contre-2/gene": "Support alone", "classement-des-egos/gene": "Too late", "alliance-temporaire/brise": "The pot breaks", "contrat-des-academies/nombre": "{n}", "contrat-des-academies/absent": "The bid stays put", "contrat-des-academies/perdu": "Beaten",
    "match-des-5-meilleurs/toi-sorti": "You're in!", "match-des-5-meilleurs/gene": "With the others", "dernier-ego/gene": "Two on it!", "dernier-ego/indice": "Nearly", "dernier-ego/nul": "Nobody", "defi-du-genie/nombre": "−{n}", "defi-du-genie/perce": "Right in the heart! −{n}", "defi-du-genie/gene": "It closes up", "defi-du-genie/brise": "The mask shatters!", "revanche/retour": "They come back", "revanche/parfait": "Flawless!", "test-d-eveil/muet": "Your limit: level {n}", "ligue-des-academies/pacte": "Joined!", "vol-de-talent/garde": "Well guarded{+}", "roi-contre-tous/touche": "The crown gives!", "roi-contre-tous/repousse": "The king holds", "zone-des-repeches/gene": "Blocked",
  },
  ball: "Just the ball", place: (x, y) => `Column ${x}, row ${y}`, pot: "The pot", less: "One token fewer", more: "One token more", who: "Towards", question: "The question",
};
/** La phrase d'un moment du récit ; une chaîne vide : rien à écrire. */
export function dit(m: Mots, mode: string, sorte: string, n?: number): string {
  const s = m.says[`${mode}/${sorte}`] ?? m.says[sorte] ?? ""; if (n === undefined && /\{(n|±)\}/.test(s)) return "";
  const k = n ?? 0, signe = k > 0 ? `+${k}` : k < 0 ? `−${-k}` : "0"; return s.replace("{+}", k > 0 ? ` +${k}` : "").replace("{±}", signe).replace("{n}", String(k));
}
