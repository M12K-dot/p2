import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ARCADE_NAMES, CLASSES } from "../src";
import { LESSON_GAMES, MATH_PROGRAMMES } from "../src/arcade/coverage";

const DIR = join(__dirname, "../../../contenu/programmes/prepa-cm/syllabus");
type File = { subject: string; chapters: { items: { code: string; text: string }[] }[] };
const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(DIR, f), "utf8")) as File] as const);
const maths = files.filter(([, d]) => d.subject === "MATH" || d.subject === "FMATH");

/** Chaque type de question listé pour une leçon doit être joué dans au moins une classe du programme. */
/** Types de question joués dans les jeux d'une classe, visibles par au moins une des séries. */
function played(level: string, tracks?: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const k of CLASSES.filter((c) => c.level === level)) for (const ch of k.chapters) {
    if (tracks && ch.tracks && !ch.tracks.some((t) => tracks.includes(t))) continue;
    for (const g of ch.games) for (const x of g[2]) out.add(x.split(":")[0]!);
  }
  return out;
}
export function gaps(): { code: string; programme: string; text: string; why: string }[] {
  const out: { code: string; programme: string; text: string; why: string }[] = [];
  for (const [id, d] of maths) for (const ch of d.chapters) for (const it of ch.items) {
    const gens = LESSON_GAMES[it.code], scopes = MATH_PROGRAMMES[id] ?? [];
    if (!gens) { out.push({ code: it.code, programme: id, text: it.text, why: "aucun jeu prévu" }); continue; }
    const unknown = gens.filter((g) => !(ARCADE_NAMES as readonly string[]).includes(g));
    const missing = gens.filter((g) => !scopes.some((s) => played(s.level, s.tracks).has(g)));
    if (missing.length === 0) continue;
    out.push({ code: it.code, programme: id, text: it.text, why: unknown.length ? `à écrire : ${unknown.join(", ")}` : `pas encore joué en ${scopes.map((s) => s.level).join(", ")} : ${missing.join(", ")}` });
  }
  return out;
}

describe("chaque leçon de maths de chaque programme a ses jeux", () => {
  it("chaque programme de maths est rattaché à une classe", () => {
    expect(maths.map(([id]) => id).filter((id) => !MATH_PROGRAMMES[id])).toEqual([]);
    expect(maths.length).toBe(Object.keys(MATH_PROGRAMMES).length);
  });
  it("aucune leçon sans jeu", () => {
    const g = gaps(), total = maths.reduce((s, [, d]) => s + d.chapters.reduce((t, c) => t + c.items.length, 0), 0);
    if (process.env.COVERAGE_REPORT) console.log(`${total - g.length}/${total} leçons couvertes\n${g.map((x) => `${x.code} (${x.programme}) : ${x.why}`).join("\n")}`);
    // Leçons encore sans jeu, listées une par une : le test échoue si une leçon s'ajoute à la liste
    // (un trou nouveau) ou si une leçon de la liste est couverte (il faut alors la retirer d'ici).
    expect(g.map((x) => `${x.code} : ${x.why}`)).toEqual(PENDING);
    expect(g.length).toBeLessThanOrEqual(43);
  });
  it("aucune leçon fantôme : chaque code de la carte existe dans un programme", () => {
    const codes = new Set(maths.flatMap(([, d]) => d.chapters.flatMap((c) => c.items.map((i) => i.code))));
    expect(Object.keys(LESSON_GAMES).filter((k) => !codes.has(k))).toEqual([]);
  });
});

/** Leçons de maths encore sans jeu (lots 3 et 4 de la couverture, en cours). À vider, jamais à allonger. */
const PENDING: string[] = [
  "BAC-MATH-CDE.SUI.1 : pas encore joué en TERMINALE : suite-nature",
  "CONCOURS-ADMIN.CALCUL.NUMERIQUE : pas encore joué en CONCOURS_BEPC : fraction-calcul, puissances, radicaux",
  "CONCOURS-ADMIN.CALCUL.EQUATIONS : pas encore joué en CONCOURS_BEPC : equation-1, systeme, systeme-marche",
  "CONCOURS-ADMIN.CALCUL.GEOMETRIE : pas encore joué en CONCOURS_BEPC : pythagore, thales, distance-milieu",
  "CONCOURS-ADMIN.CALCUL.AIRES_VOLUMES : pas encore joué en CONCOURS_BEPC : perimetre-aire, volume, conversion",
  "CONCOURS-ADMIN.CALCUL.STATS : pas encore joué en CONCOURS_BEPC : stats",
  "CONC-SCI.MATH.LIMITES : pas encore joué en CONCOURS_BAC : limites",
  "CONC-SCI.MATH.DERIVEES : pas encore joué en CONCOURS_BAC : derivee-composee, extremum",
  "CONC-SCI.MATH.INTEGRALES : pas encore joué en CONCOURS_BAC : primitive, integrale",
  "CONC-SCI.MATH.SUITES : pas encore joué en CONCOURS_BAC : suite-somme, suite-limite",
  "CONC-SCI.MATH.EQDIFF : pas encore joué en CONCOURS_BAC : equa-diff",
  "CONC-SCI.MATH.COMPLEXES : pas encore joué en CONCOURS_BAC : module-argument, racines-complexes",
  "CONC-SCI.MATH.GEOMETRIE : pas encore joué en CONCOURS_BAC : coniques, similitude, plans-3d",
  "CONC-SCI.MATH.ARITH : pas encore joué en CONCOURS_BAC : congruences, bezout",
  "CONC-SCI.MATH.PROBA : pas encore joué en CONCOURS_BAC : arbre-proba, binomiale",
  "CONC-SCI.MATH.CALCUL : pas encore joué en CONCOURS_BAC : calcul-mental, estimation, puissances",
  "GCE-A.FM.PUR.2 : à écrire : coordonnees-polaires",
  "GCE-A.FM.MEC.1 : à écrire : mhs",
  "GCE-A.MATH.PURE.1 : à écrire : methodes-numeriques",
  "GCE-A.MATH.PURE.6 : pas encore joué en LOWER_SIXTH, UPPER_SIXTH : plans-3d",
  "GCE-A.MATH.PURE.7 : pas encore joué en LOWER_SIXTH, UPPER_SIXTH : transformations",
  "GCE-A.MATH.MEC.1 : à écrire : plan-incline",
  "GCE-A.MATH.MEC.2 : à écrire : projectile",
  "GCE-A.MATH.MEC.3 : à écrire : travail-energie",
  "GCE-A.MATH.STA.3 : à écrire : loi-normale",
  "GCE-A.MATH.PG.5 : à écrire : logique",
  "GCE-A.MATH.PG.2 : à écrire : poisson",
  "GCE-A.MATH.PG.3 : à écrire : intervalle-confiance",
  "GCE-A.MATH.PG.4 : à écrire : moments",
  "GCE-O.MATH.MV.1 : pas encore joué en FORM_5 : transformations",
  "REC.CG.MATH.POURCENTAGES : pas encore joué en CONCOURS_BAC : evolutions",
  "REC.CG.MATH.FIN_SIMPLE : à écrire : escompte",
  "REC.CG.MATH.FIN_COMPOSE : à écrire : emprunt",
  "REC.CG.MATH.ANALYSE : pas encore joué en CONCOURS_BAC : limites, derivee-poly, primitive",
  "REC.CG.MATH.MATRICES : pas encore joué en CONCOURS_BAC : matrice-produit",
  "REC.CG.MATH.PROBA : pas encore joué en CONCOURS_BAC : proba, arbre-proba",
  "REC.CG.MATH.STATS : pas encore joué en CONCOURS_BAC : ecart-type, point-moyen",
  "REC.CG.MATH.SUITES : pas encore joué en CONCOURS_BAC : suite-terme, suite-somme",
  "REC.CX.MATH.DOUANE_CALCUL : à écrire : douane",
  "REC.CX.MATH.BAC_ENIEG : pas encore joué en CONCOURS_BAC : valeur-absolue, ln-exp-equation",
  "REC.CX.MATH.CALCUL_SANTE : à écrire : doses-soins",
  "REC.TE.MATH.EMPRUNT : à écrire : emprunt",
  "REC.TE.MATH.STATS : pas encore joué en CAP, PREMIERE_TECH, TERMINALE_TECH, BT : ecart-type",
];
