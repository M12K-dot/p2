/** Les mots des modes de L'Académie des Sceaux joués en volume : ce que la scène invite à faire, et ce qui surgit. */
type Mots = { /** Pendant le chargement. */ load: string; /** Rien n'est choisi. */ choose: string; /** Le geste. */ invite: string; /** Le grand bouton. */ go: string; /** Ce que la scène fait surgir, par numéro. */ mots?: Record<number, string>; [k: string]: unknown };
const fr = {
  "tournoi-des-ecoles": { load: "On accroche les lanternes", choose: "Grand ou petit cerceau ?", invite: "Lance ta lumière d'un coup de doigt dans un cerceau : elle tombe dans le plateau de ton école.", go: "Lancer", mots: { 0: "Élan", 1: "Appui", 2: "Égalité", 3: "Épreuve gagnée", 4: "Épreuve perdue" }, duel: "Choisis un sceau", duelInvite: "D'un coup de doigt, lance un sceau vers ton adversaire.", high: "Haut : élan", low: "Bas : appui" },
  "missions-d-exorcisme": { load: "On déplie la ville", choose: "Où vas-tu ?", invite: "Frotte un lieu en danger pour défaire son nœud de brume.", go: "Défaire le nœud", mots: { 0: "Nœud défait", 1: "Dernier nœud", 2: "Rang gagné" }, rest: "Se reposer", calme: "Calme de la ville" },
  "techniques-maudites": { load: "La pluie commence", choose: "Qui vises-tu ?", invite: "Pose le doigt, attends que la lumière se tende, glisse vers un duelliste et relâche.", go: "Décocher", mots: { 0: "À terre", 1: "Tu souffles un tour" } },
  "domaine-absolu": { load: "On ouvre le vide", choose: "Choisis une stèle", invite: "Lance ta lumière d'un coup de doigt dans une stèle.", go: "Frapper", mots: { 0: "Mur fendu", 1: "Tribut" }, puiser: "Puiser", briser: "Briser", ouvrir: "Ouvrir mon domaine", murs: (n: number) => `${n} mur${n > 1 ? "s" : ""}` },
} satisfies Record<string, Mots>;
export type MotsVolume = typeof fr;
const en: { [K in keyof MotsVolume]: { [L in keyof MotsVolume[K]]: MotsVolume[K][L] extends string ? string : MotsVolume[K][L] extends (...a: infer A) => string ? (...a: A) => string : Record<number, string> } } = {
  "tournoi-des-ecoles": { load: "Hanging the lanterns", choose: "High hoop or low hoop?", invite: "Flick your light into a hoop: it falls into your school's pan.", go: "Throw", mots: { 0: "Surge", 1: "Support", 2: "Tie", 3: "Trial won", 4: "Trial lost" }, duel: "Choose a seal", duelInvite: "Flick a seal towards your opponent.", high: "High: surge", low: "Low: support" },
  "missions-d-exorcisme": { load: "Unfolding the city", choose: "Where do you go?", invite: "Rub a place in danger to untie its knot of mist.", go: "Untie the knot", mots: { 0: "Knot untied", 1: "Last knot", 2: "Rank up" }, rest: "Rest", calme: "Calm of the city" },
  "techniques-maudites": { load: "The rain begins", choose: "Who do you aim at?", invite: "Press, wait for the light to stretch, slide to a duellist and let go.", go: "Let fly", mots: { 0: "Down", 1: "You rest one round" } },
  "domaine-absolu": { load: "Opening the void", choose: "Choose a stele", invite: "Flick your light into a stele.", go: "Strike", mots: { 0: "Wall cracked", 1: "Tribute" }, puiser: "Draw", briser: "Break", ouvrir: "Open my domain", murs: (n) => `${n} wall${n > 1 ? "s" : ""}` },
};
export const MOTS = { fr, en } as { fr: MotsVolume; en: MotsVolume };
