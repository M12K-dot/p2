/** Matière qu'une classe a vraiment dans P2. `tracks` vide : pour toute la classe ; sinon, seulement pour ces séries. */
export type Matiere = { name: string; lessons: number; tracks: string[] };

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Ce qu'on dit à côté du choix de la classe, pour que personne n'attende une matière qui n'y est pas. */
export function matieresLabel(subjects: readonly Matiere[], trackId = ""): string {
  if (!subjects.length) return "Cette classe n'a pas encore de jeux.";
  const mine = subjects.filter((s) => !s.tracks.length || s.tracks.includes(trackId));
  if (!trackId && mine.length < subjects.length) return "Les matières dépendent de la série.";
  if (!mine.length) return "Cette série n'a pas encore de jeux.";
  const names = mine.map((s) => (s.lessons === 1 ? `${lower(s.name)} (une seule leçon)` : lower(s.name)));
  return `${names.length > 1 ? "Matières" : "Une seule matière"} dans P2 : ${names.length > 1 ? `${names.slice(0, -1).join(", ")} et ${names.at(-1)}` : names[0]}.`;
}
