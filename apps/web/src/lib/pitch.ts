/**
 * La phrase d'accueil d'un jeu commence parfois par son ancien décor (« Chaque bonne
 * réponse fait avancer la pirogue »). Ces décors ne se dessinent plus : on garde ce
 * que l'élève va travailler. Les autres phrases disent quoi faire et restent entières.
 */
const DECOR = [
  "Fais le bon choix à chaque étal.", "Forge chaque pièce avec un calcul juste.", "Monte d'un camp à chaque bonne réponse.",
  "Garde le rythme : une bonne réponse, un battement.", "Une bonne réponse ouvre la porte suivante.", "Chaque bonne réponse fait avancer la pirogue.",
  "Make the right choice at every stall.", "Shape each piece with a correct calculation.", "Climb one camp with each right answer.",
  "Keep the beat: one right answer, one beat.", "Each right answer opens the next door.", "Each right answer moves the canoe forward.",
];

export function plainPitch(pitch: string): string {
  const d = DECOR.find((x) => pitch.startsWith(x));
  return (d && pitch.slice(d.length).trim()) || pitch;
}
