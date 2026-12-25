/** Noms des compétences ajoutées pour couvrir chaque leçon des programmes. */
import type { programmes } from "./gen-programmes";

export const PROG_SKILLS: Record<keyof typeof programmes, readonly [fr: string, en: string]> = {
  "figures-planes": ["Reconnaître les figures planes", "Recognise plane shapes"], "fraction-rationnelle": ["Fractions rationnelles", "Algebraic fractions"],
  frequences: ["Effectifs et fréquences", "Frequencies and relative frequencies"], "droites-remarquables": ["Droites remarquables du triangle", "Special lines of a triangle"],
  homothetie: ["Homothétie", "Enlargement"], reduction: ["Agrandissement et réduction", "Enlargement and reduction of solids"],
  "positions-espace": ["Droites et plans de l'espace", "Lines and planes in space"], relevements: ["Relèvements", "Bearings"], "arc-secteur": ["Arcs et secteurs", "Arcs and sectors"],
};
