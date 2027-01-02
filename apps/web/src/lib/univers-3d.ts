/**
 * Les univers ouverts en 3D. Une ligne par univers : l'ajouter ouvre la 3D et le choix « 3D ou Classique », la retirer
 * rend tout le monde à la version Classique, sans rien changer d'autre.
 */
export const UNIVERS_3D: readonly string[] = [
  "classe-furtive",
  "selection",
  "trois-epreuves",
  "academie-des-sceaux",
  "royaume-des-regles",
];
export const ouvertEn3D = (univers: string) => UNIVERS_3D.includes(univers);
