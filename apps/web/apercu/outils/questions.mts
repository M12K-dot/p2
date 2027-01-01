/** Tire, à la construction, de vrais exercices du CM2 dans toutes les matières, avec leur correction et leur bilan. */
import { createRequire, Module } from "node:module";
const load = (Module as unknown as { _load: (r: string, ...x: unknown[]) => unknown })._load; (Module as unknown as { _load: unknown })._load = (r: string, ...x: unknown[]) => (r === "server-only" ? {} : load(r, ...x)); void createRequire;
const P = await import("../../../../packages/pedagogy/src/index.ts"), { PROGRAMMES } = await import("../../../../packages/pedagogy/src/arcade/sciences/programmes.ts"), { reviewOf } = await import("../../src/server/learning/review.ts"), { vueDe } = await import("./vue.ts");
export const MATIERES: Record<string, string> = { MATH: "Mathématiques", SCIENCES: "Sciences et technologies", LANGUE_FRANCAISE: "Langue française", HISTORY: "Histoire", GEOGRAPHY: "Géographie", ECM: "Éducation à la citoyenneté", ANGLAIS: "Anglais", ICT: "Informatique", EDUCATION_ARTISTIQUE: "Éducation artistique", EPS: "Éducation physique", CULTURES_NATIONALES: "Cultures nationales" };
const PLACE = new Set(["PLACE", "CELLS", "TOUCHE", "PTABLE", "COUNT", "SPOTS", "LOGIC"]), BUILD = new Set(["CIRCUIT", "LAB", "MOLECULE", "BALANCE", "MOVES", "SHAPE", "TREE"]);
/** La façon de répondre : même règle que `shapeOf` du site (`server/univers/basket.ts`). */
const formeDe = (i: { layout?: string; spec: { type: string } }) => { const t = i.spec.type; return (i.layout === "copy" || t === "ORDER" ? "ordonner" : i.layout || PLACE.has(t) ? "ranger" : BUILD.has(t) ? "construire" : P.isLab(i.spec as never) || P.isBoard(i.spec as never) || t === "POINT" ? "regler" : "calculer") as "ordonner" | "ranger" | "construire" | "regler" | "calculer"; };
/** Les deux copies à juger d'un exercice, la juste et la fausse, comme `withCopy` du site ; null : cet exercice ne s'y prête pas. */
const copiesDe = (i: { hints: string[] }, graine: number) => { const c = [true, false].map((x) => P.copieDe(i as never, x, new P.Rng(graine))); return c[0] && c[1] ? { juste: c[0].lignes, fausse: c[1].lignes, faux: c[1].faux, indices: i.hints } : null; };
/** Une même partie ne doit pas poser deux fois la même question : sept tirages par chapitre et par difficulté. */
const PAR = Number(process.env.PAR ?? 7);
const SUITE = 8;
export function questions() {
  const chapitres = PROGRAMMES.filter((c) => c.level === "CM2").flatMap((c) => c.chapters.filter((k) => !/blanches|plus loin/.test(k.title)).map((k, i) => ({ id: `c:${c.subject}-${i}`, subject: c.subject, label: k.title, gens: k.lessons.flatMap((l) => l.gens.map((g) => ({ g, lecon: l.title }))) })));
  const tire = (g: string, lecon: string, graine: number, d: number, k: number) => { const key = `${g}.fr.v1` as never; if (!P.isGeneratorKey(key)) return null; const inst = { ...P.generate(key, graine, d as 1), lang: "fr" as const }; return { lecon, forme: formeDe(inst as never), vue: vueDe(inst as never), spec: inst.spec, solution: inst.solution, review: reviewOf(inst.spec, inst.solution, key, "fr", k), copies: copiesDe(inst as never, graine) }; };
  type T = NonNullable<ReturnType<typeof tire>>;
  return { matieres: MATIERES, chapitres: chapitres.map((c) => ({
    id: c.id, subject: c.subject, label: c.label,
    tirages: [1, 2, 3].map((d) => { const out: T[] = []; for (let k = 0; k < PAR * 4 && out.length < PAR; k++) { const { g, lecon } = c.gens[(k * 5 + d) % c.gens.length]!, t = tire(g, lecon, 1000 + k * 37 + d, d, k); if (t) out.push(t); } return out; }),
    /** Le même exercice, avec d'autres nombres à chaque manche, pour les modes qui demandent `same`. */
    suite: c.gens.map(({ g, lecon }) => Array.from({ length: SUITE }, (_, k) => tire(g, lecon, 5000 + k * 53, 3, k))).find((x): x is T[] => x.every(Boolean)) ?? [],
  })) };
}
