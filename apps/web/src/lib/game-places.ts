/**
 * Où se range un jeu, et où ramener l'élève après une partie.
 *
 * Un « lieu » est une courte étiquette : l'adresse d'une leçon (« jeux-equations »),
 * un type de révision dans une matière (« cartes:MATH ») ou le boss (« :boss »).
 * Partagé entre le serveur et le navigateur : aucune donnée, aucun contenu.
 */

/** Types d'exercice, dans l'ordre où une leçon les montre. */
export const GAME_TYPES = ["exercices", "quetes", "manipuler", "etapes", "calcul", "cartes"] as const;
export type GameType = (typeof GAME_TYPES)[number];
/** Types qui portent aussi sur plusieurs leçons : ils ont leur propre page par matière. */
export const REVISION_TYPES = ["cartes", "etapes", "calcul"] as const satisfies readonly GameType[];
export type RevisionType = (typeof REVISION_TYPES)[number];
export const isRevisionType = (x: string): x is RevisionType => (REVISION_TYPES as readonly string[]).includes(x);

const BY_SCENE: Record<string, GameType> = { quete: "quetes", atelier: "manipuler", cartes: "cartes", danse: "etapes", griot: "calcul" };
/** Le décor d'un jeu dit ce qu'on y fait ; tout décor inconnu est un exercice ordinaire. */
export const typeOfScene = (scene: string): GameType => BY_SCENE[scene] ?? "exercices";

export const BOSS_PLACE = ":boss";
export const revisionPlace = (type: RevisionType, subject: string) => `${type}:${subject}`;

const PLACE = /^(:boss|[a-z0-9-]{1,80}|(cartes|etapes|calcul):[A-Z0-9_]{1,40})$/;
/** Lieu reçu d'un formulaire ou d'une adresse : rien d'autre qu'une étiquette connue ne passe. */
export const readPlace = (x: unknown): string | null => (typeof x === "string" && PLACE.test(x) ? x : null);

/** Page d'un lieu, à la hauteur du jeu quitté (`game`), avec un message si la partie n'a pas pu s'ouvrir. */
export function placePath(place: string | null, o: { game?: string; error?: string } = {}): string {
  const [type, subject] = place?.includes(":") ? place.split(":") : [];
  const query = new URLSearchParams();
  let path = "/eleve/jeux", hash = o.game ? `#${o.game}` : "";
  if (place === BOSS_PLACE) hash = "#boss";
  else if (type && subject) { path = `/eleve/jeux/${type}`; query.set("matiere", subject); }
  else if (place) path = `/eleve/chapitre/${place}/jeux`;
  else hash = "";
  if (o.error) query.set("erreur", o.error);
  return `${path}${query.size ? `?${query}` : ""}${hash}`;
}
/** La liste des leçons d'une matière, à la hauteur d'une leçon. */
export const lessonsPath = (subject: string, slug?: string) => `/eleve/jeux?matiere=${encodeURIComponent(subject)}${slug ? `#lecon-${slug}` : ""}`;
/** Page d'une partie, qui se souvient d'où vient l'élève. */
export const sessionPath = (id: string, chapter: string, place: string | null) => `/eleve/partie/${id}${place && place !== chapter ? `?de=${encodeURIComponent(place)}` : ""}`;
