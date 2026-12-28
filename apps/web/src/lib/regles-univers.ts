import { REGLES_ACADEMIE } from "./regles-academie";

/** Noms des réglages de modes, pour l'écran d'administration. `mode.réglage` passe avant le nom commun. */
export const RULE_LABELS: Record<string, string> = {
  rounds: "Manches, partie complète", shortRounds: "Manches, partie courte", toughness: "Solidité par agent (plus haut : plus dur)", damage: "Force d'un coup réussi", group: "Multiplicateur du tir groupé", cover: "Abris par agent", aim: "Multiplicateur après s'être mis à l'abri", breakBonus: "Prime pour un point brisé", lastHit: "Prime du dernier tir",
  shields: "Boucliers, partie complète", shortShields: "Boucliers, partie courte", study: "Force gagnée par observation", studyMax: "Observations cumulables", shard: "Points par éclat", core: "Force du tir au cœur",
  wall: "Solidité des murs", power: "Force d'une attaque", guard: "Force d'une protection", counter: "Part du coup renvoyée", sync: "Multiplicateur de la synchro",
  push: "Poids d'une pesée", final: "Multiplicateur de la dernière pesée", weigh: "Points par pesée", convert: "Points par ralliement", camp: "Points du camp gagnant",
  success: "Points d'une mission réussie", burned: "Points d'une mission percée à jour", search: "Points par fouille", seen: "Points pour une mission devinée, ou alerte quand un gardien voit un agent", wrong: "Points perdus pour une fausse accusation",
  alert: "Alerte supportée, seul", alertPerAgent: "Alerte en plus par équipier", decoys: "Leurres", slack: "Tours en plus du chemin le plus court", clue: "Points par indice", safe: "Points par discrétion", exit: "Points pour la sortie",
  ...REGLES_ACADEMIE,
};
