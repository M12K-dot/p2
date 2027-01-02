/** Les emblèmes du lycée, gravés sur 48 × 48 : règles, lots, membres du conseil, insignes. `c` la forme, `f` le creux, `a` l'accent. */
import { G, boite, cercle, etoile, plein, rond, svg, trait } from "./gravure";

type Dessin = (c: string, f: string, a: string) => string;
const livre: Dessin = (c, f) => plein("M4 12C12 8 19 9 24 13 29 9 36 8 44 12V39C36 35 29 36 24 40 19 36 12 35 4 39Z", c) + trait("M24 14V39M9 17q6-2 11 1M9 23q6-2 11 1M9 29q6-2 11 1M39 17q-6-2-11 1M39 23q-6-2-11 1M39 29q-6-2-11 1", f, 1.6);
const montagne: Dessin = (c, f) => plein("M2 40 17 12 24 24 31 8 46 40Z", c) + plein("M17 12 21.500 19.500 17 23 13 19ZM31 8 36 19 31 22 27 17Z", f) + trait("M10 36 17 25M28 36l5-12", f, 1.2);
const sablier: Dessin = (c, f, a) => plein("M9 4H39V9H36C36 18 30 21 26 24 30 27 36 30 36 39H39V44H9V39H12C12 30 18 27 22 24 18 21 12 18 12 9H9Z", c) + plein("M15 11H33C32 17 28 19 24 22 20 19 16 17 15 11Z", f) + plein("M24 26C29 29 32 32 33 38H15C16 32 19 29 24 26Z", f) + plein("M18 15H30C28 18 26 19 24 21 22 19 20 18 18 15ZM17 38C18 34 21 33 24 33S30 34 31 38Z", a) + trait("M24 21V33", a, 1.4);
const filet: Dessin = (c, f, a) => trait("M5 6V44M43 6V44", c, 4) + trait("M5 15C12 34 36 34 43 15", c, 3) + trait("M5 22C13 42 35 42 43 22M11 24 18 37M17 28 26 38M24 29V38.500M31 28 22 38M37 24 30 37", c, 1.8) + rond(24, 13, 5, a) + trait("M24 2V5M16 5 18 8M32 5 30 8", a, 2) + rond(0, 0, 0, f);
const lanterne: Dessin = (c, f, a) => trait("M16 12C16 3 32 3 32 12", c, 2.6) + plein("M13 12H35V16H13ZM11 40H37V44H11ZM15 16H33L36 40H12Z", c) + plein("M17.500 19H30.500L33 37H15Z", f) + plein("M24 21C28 26 29 28 29 31A5 5 0 0 1 19 31C19 28 20 26 24 21Z", a) + trait("M3 28H8M40 28H45M6 18 10 21M42 18 38 21", c, 2);
const compas: Dessin = (c, f, a) => trait("M24 9 11 42M24 9 37 42", c, 4.2) + rond(24, 9, 6, c) + rond(24, 9, 2.4, f) + trait("M13 31C19 36 29 36 35 31", a, 2.4) + trait("M24 3V-1", c, 3);
const balance: Dessin = (c, f, a) => trait("M24 6V40M8 14H40", c, 3) + rond(24, 7, 4, a) + trait("M8 14 2 28M8 14 14 28M40 14 34 28M40 14 46 28", c, 1.6) + plein("M1 28H15C15 34 1 34 1 28ZM33 28H47C47 34 33 34 33 28Z", c) + plein("M14 40H34L37 45H11Z", c) + trait("M14 42.500H34", f, 1);
const couronne: Dessin = (c, f, a) => plein("M5 38 3 14 14 23 24 7 34 23 45 14 43 38Z", c) + rond(3, 13, 3, a) + rond(24, 6, 3.4, a) + rond(45, 13, 3, a) + trait("M7 33H41", f, 1.8) + rond(24, 27, 3, f) + rond(14, 29, 1.8, f) + rond(34, 29, 1.8, f) + boite(5, 40, 38, 4.5, c);
const loupe: Dessin = (c, f, a) => trait("M29 29 43 43", c, 6.5) + rond(19, 19, 16, c) + rond(19, 19, 11.5, f) + trait("M12 19C15 13 23 13 26 19 23 25 15 25 12 19Z", a, 1.8) + rond(19, 19, 3, a);

export const EMBLEMES = {
  // lots, avantages, contraintes et lois
  indice: lanterne, lanterne, matiere: livre, discipline: livre, etude: livre, dur: montagne, exigence: montagne, filet, sablier,
  chance: (c, f, a) => trait("M9 28A15.500 15.500 0 1 0 14 12", c, 4) + plein("M5 13 19 8 17 22Z", c) + plein(etoile(24, 25, 8), a),
  double: (c, f, a) => cercle(17, 24, 13, c, 4) + cercle(31, 24, 13, a, 4) + trait("M24 13.500C27 17 28 21 28 24S27 31 24 34.500", c, 4),
  brouillage: (c) => trait("M4 12q5-6 10 0t10 0 10 0 10 0M4 22q5-6 10 0t10 0 10 0 10 0M4 32q5-6 10 0t10 0 10 0 10 0M4 42q5-6 10 0t10 0 10 0 10 0", c, 3.2),
  temps: (c, f, a) => rond(24, 27, 18, c) + rond(24, 27, 13.5, f) + boite(20, 3, 8, 6, c) + trait("M38 11 42 15", c, 3.4) + trait("M24 27V18", c, 2.6) + trait("M24 27 31 31", a, 2.6) + trait("M24 15.500V17M24 37V38.500M12.500 27H14M34 27H35.500", c, 1.5),
  regle: (c, f, a) => `<g transform="rotate(-38 24 24)">${boite(1, 16, 46, 16, c)}${trait("M7 16V24M13 16V21M19 16V24M25 16V21M31 16V24M37 16V21M43 16V24", f, 1.8, { cap: "butt" })}${boite(1, 28, 23, 4, a)}</g>`,
  avance: (c, f, a) => trait("M11 45V5", c, 3.4) + plein("M12 6H40L33 15 40 24H12Z", a) + plein("M5 43H17V46H5Z", c),
  facile: (c, f) => plein("M42 4C20 4 9 17 9 33L5 45 8 46 13 37C31 37 42 25 42 4Z", c) + trait("M12 36 34 12M19 28H29M23 22H33M16 32h8", f, 1.5),
  inverse: (c, f, a) => plein("M16 4H32V24H42L24 44 6 24H16Z", c) + trait("M20 9V27H15L24 37 33 27H28V9", f, 1.6) + rond(24, 14, 2.4, a),
  penurie: (c, f, a) => plein("M8 6H40C40 22 34 27 27 28V38H35V43H13V38H21V28C14 27 8 22 8 6Z", c) + plein("M13 10H35C34 19 30 23 24 23S14 19 13 10Z", f) + trait("M20 20.500Q24 23 28 20.500", a, 2.2),
  handicap: (c, f, a) => plein("M4 44V34H16V25H28V16H40V8H44V44Z", c) + trait("M8 39H40M20 30H40M32 21H40", f, 1.3) + plein("M8 28 12 19 5 21ZM12 19 24 8", a) + trait("M7 27 27 7M19 7H27V15", a, 2.6),
  audace: (c, f, a) => plein("M28 2 8 27H21L17 46 40 19H26Z", c) + trait("M25 10 14.500 23.500H26L22.500 35", f, 1.4) + rond(38, 38, 3, a),
  treve: (c, f, a) => plein("M10 46V24C10 20 15 20 15 24V11C15 7 20 7 20 11V8C20 4 25.500 4 25.500 8V11C25.500 7 31 7 31 11V26L36 21C39 18 43 21 40 25L32 38V46Z", c) + trait("M20 12V23M25.500 11V23", f, 1.3) + trait("M10 41H32", a, 2.4),
  solidaire: (c, f, a) => cercle(16, 24, 11, c, 5) + cercle(32, 24, 11, c, 5) + cercle(16, 24, 11, f, 1) + cercle(32, 24, 11, f, 1) + rond(24, 24, 4.4, a),
  // membres du conseil
  voile: (c, f, a) => plein("M4 12C12 6 18 9 24 13 30 9 36 6 44 12 45 27 38 37 29 36 26 35 25 31 24 31S22 35 19 36C10 37 3 27 4 12Z", c) + plein("M9 18C14 15 19 18 21 23 16 26 11 24 9 18ZM39 18C34 15 29 18 27 23 32 26 37 24 39 18Z", f) + trait("M44 14 47 40M4 14 1 40", a, 1.8),
  compas, balance, loupe, couronne,
  // postures
  assaut: (c, f, a) => plein("M40 3 45 8 20 33 15 28Z", c) + plein("M9 24 24 39 20 43 5 28Z", a) + trait("M12 36 4 44", c, 5) + trait("M39 9 19 29", f, 1.2),
  feinte: (c, f, a) => trait("M6 38C6 22 18 26 24 20S30 6 42 8", c, 4) + plein("M44 3 47 14 36 13Z", c) + trait("M10 44C14 34 28 34 34 26", a, 2.4, { dash: "3 4" }),
  garde: (c, f, a) => plein("M24 2 43 9C43 28 36 39 24 46 12 39 5 28 5 9Z", c) + plein("M24 8 37 13C37 26 32 34 24 39Z", f, 0.9) + trait("M24 15V31M16 22H32", a, 2.8),
  // serments et objectifs
  tenir: (c, f, a) => rond(24, 22, 17, c) + plein("M14 34 10 47 18 43 22 47 24 38ZM34 34 38 47 30 43 26 47 24 38Z", a) + trait("M16 22 22 28 33 16", f, 3.6),
  trahir: (c, f, a) => plein("M24 5A17 17 0 0 1 28 38.500L22 30 28 24 20 18Z", c) + plein("M20 5.500A17 17 0 0 0 22 39L16 30 22 24 14 18Z", c) + trait("M40 4 8 44", a, 2.4) + rond(24, 22, 0, f),
  fidele: (c, f, a) => plein("M24 44C8 32 4 24 4 16A10 10 0 0 1 24 12 10 10 0 0 1 44 16C44 24 40 32 24 44Z", c) + trait("M15 24 22 30 33 18", f, 3) + rond(24, 6, 2, a),
  diplomate: (c, f, a) => plein("M8 6H34L40 12V42H8Z", c) + trait("M14 15H30M14 21H34M14 27H28", f, 1.8) + rond(31, 36, 6, a) + trait("M12 38q4-6 7 0t6-1", f, 1.6),
  traitre: (c, f, a) => plein("M4 8 24 14 44 8C44 30 36 40 24 45 12 40 4 30 4 8Z", c) + plein("M10 18 21 22 18 28 11 26ZM38 18 27 22 30 28 37 26Z", f) + trait("M15 37 24 33 33 37", a, 2.4),
  solitaire: (c, f, a) => trait("M24 45V16", c, 3) + plein("M24 3 33 20 15 20ZM24 12 37 32H11Z", c) + trait("M3 45H45", a, 2.2) + trait("M19 27H29", f, 1.2),
  // vitrine
  plume: (c, f) => plein("M42 4C20 4 9 17 9 33L5 45 8 46 13 37C31 37 42 25 42 4Z", c) + trait("M12 36 34 12M19 28H29M23 22H33M16 32h8", f, 1.5),
  clef: (c, f, a) => cercle(15, 15, 9.5, c, 5) + trait("M22 22 42 42", c, 5) + trait("M34 34 40 28M39 39 45 33", c, 4) + rond(15, 15, 3, a),
  chouette: (c, f, a) => plein("M8 4 17 9H31L40 4 41 26C41 38 33 45 24 45S7 38 7 26Z", c) + rond(16, 19, 7, f) + rond(32, 19, 7, f) + rond(16, 19, 3, c) + rond(32, 19, 3, c) + plein("M24 22 28 27 24 32 20 27Z", a) + trait("M16 36q2 3 4 0M22 36q2 3 4 0M28 36q2 3 4 0M19 41q2 3 4 0M25 41q2 3 4 0", f, 1.3),
  panthere: (c, f, a) => plein("M5 6 15 11C21 8 27 8 33 11L43 6 41 21C43 33 35 44 24 45 13 44 5 33 7 21Z", c) + plein("M12 21 21 24 17 28 12 26ZM36 21 27 24 31 28 36 26Z", a) + plein("M20 32H28L24 36Z", f) + trait("M24 36V39M18 41Q24 38 30 41M24 11V18M18 13 20 18M30 13 28 18", f, 1.5),
  calebasse: (c, f, a) => plein("M19 3H29V9C28 14 31 17 34 20 44 30 38 45 24 45S4 30 14 20C17 17 20 14 19 9Z", c) + trait("M12 27H36M11 32H37", f, 1.3) + trait("M12 29.500 16 27M16 32 20 27M20 32 24 27M24 32 28 27M28 32 32 27M32 32 36 28", a, 1.3) + trait("M17 9H31", a, 2.2),
  tambour: (c, f, a) => plein("M7 7H41L34 44H14Z", c) + `<ellipse cx="24" cy="8" rx="17" ry="5" fill="${f}" stroke="${c}" stroke-width="2.4"/>` + trait("M9 14 16 30 22 14 28 30 34 14 38 24M14 36H34M13 32H35", a, 1.6),
  baobab: (c, f, a) => plein("M18 44C20 34 16 30 17 22 11 21 6 19 4 15 10 17 15 17 18 16 15 12 13 9 13 4 17 9 20 12 22 14 22 10 22 6 24 2 26 6 26 10 27 14 29 12 32 9 35 4 35 9 33 12 30 16 34 17 39 17 44 15 42 19 37 21 31 22 32 30 28 34 30 44Z", c) + [[6, 12], [13, 5], [24, 4], [35, 5], [42, 12]].map(([x, y]) => rond(x!, y!, 4.6, a)).join("") + trait("M22 40V26M26 40V26", f, 1.2) + trait("M8 45H40", c, 2.6),
  // bannières de la révolution
  soleil: (c, f, a) => rond(24, 24, 10, c) + trait(Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return `M${(24 + Math.cos(t) * 14).toFixed(1)} ${(24 + Math.sin(t) * 14).toFixed(1)}L${(24 + Math.cos(t) * (i % 2 ? 18 : 22)).toFixed(1)} ${(24 + Math.sin(t) * (i % 2 ? 18 : 22)).toFixed(1)}`; }).join(""), c, 3) + rond(24, 24, 4, f) + rond(24, 24, 0, a),
  vague: (c) => trait("M3 18C9 6 19 6 20 16S30 28 34 18 42 8 46 12M3 30C9 18 19 18 20 28S30 40 34 30 42 20 46 24M3 42C9 30 19 30 20 40", c, 3.6),
  epine: (c, f, a) => trait("M24 46C24 34 14 30 14 20S24 10 24 3M24 34C30 32 34 26 34 18", c, 3.2) + plein("M14 24 4 20 13 17ZM22 9 32 7 25 14ZM33 23 43 21 35 16ZM17 32 8 35 20 37Z", c) + rond(34, 13, 4.5, a) + rond(0, 0, 0, f),
  ordre: (c, f, a) => plein("M24 2 44 14V34L24 46 4 34V14Z", c) + plein("M24 8 38.500 17V31L24 40 9.500 31V17Z", f) + trait("M24 12V36M14 18 34 30M34 18 14 30", a, 2.4),
  // affiches des modes
  jetons: (c, f, a) => [0, 1, 2, 3].map((i) => `<ellipse cx="16" cy="${40 - i * 6}" rx="12" ry="4.500" fill="${c}" stroke="${f}" stroke-width="1.2"/>`).join("") + [0, 1].map((i) => `<ellipse cx="34" cy="${40 - i * 6}" rx="11" ry="4.200" fill="${a}" stroke="${f}" stroke-width="1.2"/>`).join(""),
  masque: (c, f, a) => plein("M6 6C18 11 30 11 42 6 44 28 36 42 24 46 12 42 4 28 6 6Z", c) + plein("M24 9.500C30 10 36 9 42 6 44 28 36 42 24 46Z", a) + plein("M11 20 21 23 18 28 12 27Z", f) + plein("M37 20 27 23 30 28 36 27Z", f) + trait("M16 35Q20 39 24 36", f, 2) + trait("M24 36Q28 32 32 36", f, 2),
  main: (c, f, a) => [-22, -6, 10].map((r, i) => `<g transform="rotate(${r} 24 52)">${boite(14, 8, 20, 30, i === 2 ? a : c, { r: 2.5, s: f, sw: 1.6 })}</g>`).join(""),
  registre: (c, f, a) => plein("M6 5H40V43H6Z", c) + boite(11, 5, 1.6, 38, f) + trait("M17 13H35M17 19H35M17 25H29", f, 1.6) + plein("M27 27H42V45L34.500 40 27 45Z", a),
  pyramide: (c, f, a) => plein("M18 4H30V13H18ZM10 17H38V27H10ZM3 31H45V43H3Z", c) + trait("M24 17V27M17 31V43M31 31V43", f, 1.6) + plein(etoile(24, 8.5, 4), a),
  banniere: (c, f, a) => trait("M9 46V3", c, 3.4) + plein("M10 5H44L36 17 44 29H10Z", a) + rond(23, 17, 6, f) + rond(9, 3, 3, c),
  cadre: (c, f, a) => boite(5, 5, 38, 38, c) + boite(11, 11, 26, 26, f) + trait("M24 11 20 20 28 26 22 37", a, 2.4) + trait("M20 20 13 23M28 26 36 24", a, 1.4),
  roue: (c, f, a) => rond(24, 24, 21, c) + rond(24, 24, 16.5, f) + trait("M24 8V40M8 24H40M12.700 12.700 35.300 35.300M35.300 12.700 12.700 35.300", c, 2.2) + rond(24, 24, 5, a) + plein("M24 0 28 8H20Z", a),
  marteau: (c, f, a) => `<g transform="rotate(-38 24 20)">${boite(10, 8, 28, 15, c)}${boite(7, 6, 5, 19, a)}${boite(36, 6, 5, 19, a)}${boite(21.5, 23, 5, 24, c)}</g>` + boite(26, 41, 20, 5, c) + rond(0, 0, 0, f),
  ruban: (c, f, a) => plein("M2 16 18 12 30 24 18 36 2 32 8 24ZM46 16 30 12 18 24 30 36 46 32 40 24Z", c) + rond(24, 24, 9, a) + rond(24, 24, 5, f) + trait("M21.500 24 23.500 26 27 22", c, 1.6),
  cadran: (c, f, a) => rond(24, 24, 21, c) + rond(24, 24, 16, f) + trait("M24 10V14M24 34V38M10 24H14M34 24H38", c, 2.6) + rond(24, 24, 7, c) + trait("M24 24 32 13", a, 3.2) + rond(24, 24, 2.6, a),
  tour: (c, f, a) => [0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${24 + [0, 1.5, -1, 2.5, 0.5, 4][i]!}" cy="${42 - i * 6.6}" rx="12.500" ry="4.200" fill="${i > 3 ? a : c}" stroke="${f}" stroke-width="1.2"/>`).join(""),
  portes: (c, f, a) => [2, 11.5, 21, 30.5, 40].map((x, i) => plein(`M${x} 44V18A3.500 ${i === 2 ? 10 : 6} 0 0 1 ${x + 6} 18V44Z`, i === 2 ? a : c)).join("") + trait("M1 45H47", c, 2.2) + rond(0, 0, 0, f),
} satisfies Record<string, Dessin>;
export type Embleme = keyof typeof EMBLEMES;
export const embleme = (k: string, c: string = G.encre, f: string = G.papier, a: string = G.prune): string => (EMBLEMES[k as Embleme] ?? EMBLEMES.ordre)(c, f, a);
export const emblemeSvg = (k: string, c?: string, f?: string, a?: string) => svg(48, 48, embleme(k, c, f, a));
export const EMBLEME_DU_MODE: Readonly<Record<string, Embleme>> = {
  "la-table-des-engagements": "jetons", "le-bluff": "masque", "la-main-secrete": "main", "le-systeme-des-dettes": "registre", "le-conseil-des-eleves": "pyramide", "la-revolution": "banniere", "le-jeu-des-mensonges": "cadre", "la-roue-des-contraintes": "roue",
  "les-encheres": "marteau", "le-match-a-handicap": "balance", "la-bataille-des-alliances": "ruban", "le-jeu-a-information-cachee": "cadran", "double-ou-rien": "tour", "le-defi-du-conseil": "portes", "la-reine-du-jeu": "couronne",
};
