/** Noms des compétences ajoutées pour couvrir chaque leçon des programmes. */
import type { programmes } from "./gen-programmes";

export const PROG_SKILLS: Record<keyof typeof programmes, readonly [fr: string, en: string]> = {
  "figures-planes": ["Reconnaître les figures planes", "Recognise plane shapes"], "fraction-rationnelle": ["Fractions rationnelles", "Algebraic fractions"],
  frequences: ["Effectifs et fréquences", "Frequencies and relative frequencies"], "droites-remarquables": ["Droites remarquables du triangle", "Special lines of a triangle"],
  homothetie: ["Homothétie", "Enlargement"], reduction: ["Agrandissement et réduction", "Enlargement and reduction of solids"],
  "positions-espace": ["Droites et plans de l'espace", "Lines and planes in space"], relevements: ["Relèvements", "Bearings"], "arc-secteur": ["Arcs et secteurs", "Arcs and sectors"],
  "valeur-absolue": ["Valeur absolue", "Absolute value"], regionnement: ["Régionnement du plan", "Regions of the plane"], "ecart-type": ["Variance et écart type", "Variance and standard deviation"],
  parite: ["Parité d'une fonction", "Even and odd functions"], barycentre: ["Barycentre", "Barycentre"], transformations: ["Transformations du plan", "Transformations of the plane"],
  "fonction-rationnelle": ["Asymptotes d'une fonction rationnelle", "Asymptotes of rational functions"], sphere: ["Sphère dans l'espace", "Spheres in space"], rentabilite: ["Coût, recette et bénéfice", "Cost, revenue and profit"],
  tvi: ["Théorème des valeurs intermédiaires", "Intermediate value theorem"], "suite-limite": ["Limite et sens de variation d'une suite", "Limits and monotonic sequences"], "racines-complexes": ["Équations dans ℂ", "Equations in ℂ"],
  similitude: ["Similitudes directes", "Direct similarities"], "plans-3d": ["Plans de l'espace", "Planes in space"], bezout: ["Bézout et Gauss", "Bezout and Gauss"],
  "noyau-image": ["Noyau et image", "Kernel and image"], graphes: ["Graphes", "Graphs"],
  "methodes-numeriques": ["Méthodes numériques", "Numerical methods"], "plan-incline": ["Plan incliné et frottement", "Inclined planes and friction"], projectile: ["Projectiles", "Projectiles"],
  "travail-energie": ["Travail, énergie et puissance", "Work, energy and power"], "loi-normale": ["Loi normale", "The normal distribution"], logique: ["Logique et relations", "Logic and relations"],
  poisson: ["Loi de Poisson", "The Poisson distribution"], "intervalle-confiance": ["Intervalle de confiance et test", "Confidence intervals and tests"], moments: ["Moments et centre de masse", "Moments and centre of mass"],
  "coordonnees-polaires": ["Coordonnées polaires", "Polar coordinates"], mhs: ["Mouvement harmonique simple", "Simple harmonic motion"],
  escompte: ["Intérêt simple et escompte", "Simple interest and discounting"], emprunt: ["Emprunts à annuités constantes", "Loans with equal payments"], douane: ["Calculs de douane", "Customs calculations"], "doses-soins": ["Calculs de doses et de débits", "Doses and drip rates"],
};
