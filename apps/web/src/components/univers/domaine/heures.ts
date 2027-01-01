/** Les cinq étapes de la nuit, et les modes qui s'y jouent. Un mode coupé par l'administration disparaît de son heure. */
export const HEURES: readonly { fill: string; dark: boolean; modes: readonly string[] }[] = [
  { fill: "#ffb38d", dark: false, modes: ["le-plan-d-evasion", "la-collecte-d-informations", "le-compte-a-rebours"] },
  { fill: "#66457f", dark: true, modes: ["le-gardien", "les-ressources-limitees", "le-plan-secret"] },
  { fill: "#2b2358", dark: true, modes: ["la-taupe", "la-porte-interdite", "la-carte-incomplete"] },
  { fill: "#3d2b55", dark: true, modes: ["le-sauvetage", "la-double-mission", "la-fausse-sortie"] },
  { fill: "#a3c6ea", dark: false, modes: ["la-nuit-de-l-evasion", "la-survie-en-foret", "l-evasion-ultime"] },
];
