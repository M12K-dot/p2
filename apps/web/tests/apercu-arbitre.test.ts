/** La copie privée pose les mêmes sortes de questions que le site : une réponse, une copie à juger, la même question toute la partie. */
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Demand, Engine } from "../../../packages/pedagogy/src/univers/moteur";
import { pieges } from "../../../packages/pedagogy/src/univers/trois-epreuves/pieges";
import { genie } from "../../../packages/pedagogy/src/univers/selection/genie";

vi.stubGlobal("location", { search: "" });
const A = await import("../apercu/outils/arbitre"), { questions } = await import("../apercu/outils/questions.mts");
let jeu: ReturnType<typeof questions>;
beforeAll(() => { process.env.PAR = "7"; jeu = questions(); }, 60_000);

/** Un moteur d'essai : il demande ce qu'on lui dit, et garde les réussites. */
const essai = (d: () => Demand) => ({ rules: { parse: () => ({}) }, variants: ["a"], seats: { min: 1, max: 1, fill: 1 }, teams: 0, setup: () => ({ r: 1, scores: [] as number[] }), clock: (s: { r: number }) => ({ round: s.r, rounds: 20 }), active: () => true, check: (_s: unknown, _i: number, c: unknown) => c, demand: d, bot: () => 1, resolve: (s: { r: number; scores: number[] }, m: { score: number }[]) => ({ state: { r: s.r + 1, scores: [...s.scores, m[0]!.score] }, events: [], outcome: null }), view: (s: unknown) => s }) as unknown as Engine;
const ouvre = (m: Engine, graine = 5) => { A.charge(jeu, { code: "essai", moteurs: { m } }); return A.ouvre("m", "Essai", { graine }); };
const choisit = async (v: { turn: number }, c: unknown = 1) => { const r = await A.chooseAction("", v.turn, c); if (!r.ok) throw new Error(r.error); return r.view!; };

/** La bonne réponse d'un énoncé, telle que l'écran l'enverrait. */
type Spec = { type: string; correct?: string; expected?: unknown; parts?: { id: string; spec: Spec }[] };
const bonne = (x: unknown): unknown => { const s = x as Spec; return s.type === "MULTI_STEP" ? Object.fromEntries(s.parts!.map((p) => [p.id, bonne(p.spec)])) : s.type === "MULTIPLE_CHOICE" ? s.correct : Array.isArray(s.expected) ? s.expected.join(",") : s.expected; };

describe("copie privée : toutes les sortes de questions", () => {
  it("chaque chapitre a de quoi faire juger une copie, ou sa matière, ou une autre", () => {
    const avec = jeu.chapitres.filter((c) => c.tirages.flat().some((t) => t.copies)); expect(avec.length).toBeGreaterThan(jeu.chapitres.length / 2);
    for (const c of avec) for (const t of c.tirages.flat()) if (t.copies) { expect(t.copies.faux.length).toBeGreaterThan(0); expect(t.copies.fausse).not.toEqual(t.copies.juste); }
  });
  for (const juste of [true, false]) it(`une copie ${juste ? "juste" : "fausse"} se juge, sans montrer les choix`, async () => {
    const v = ouvre(essai(() => ({ topic: jeu.chapitres[3]!.id, difficulty: 1, copy: juste }))), q = await choisit(v);
    expect(q.copy!.length).toBeGreaterThan(0); expect(q.question!.input).toBe("copie"); expect(q.question!.choices ?? q.question!.parts ?? q.question!.layout).toBeUndefined();
    const vide = await A.answerAction({ answer: {}, hintsUsed: 0 }); expect("unreadable" in vide && vide.unreadable).toBeTruthy();
    const r = await A.answerAction({ answer: { fair: juste }, hintsUsed: 0 }); if (!("verdict" in r)) throw new Error("pas corrigée");
    expect(r.verdict!.correct).toBe(true); expect(r.review!.options).toBeNull(); expect((r.view!.world as { scores: number[] }).scores).toEqual([1]); expect(r.view!.copy).toBeNull();
    await choisit(r.view!); const raté = await A.answerAction({ answer: { fair: !juste }, hintsUsed: 0 }); expect("verdict" in raté && raté.verdict!.correct).toBe(false);
    if (!juste && "verdict" in raté) expect(raté.verdict!.feedback).toMatch(/L'erreur était ici/);
  });
  it("une question ordinaire reste ordinaire", async () => { const q = await choisit(ouvre(essai(() => ({ topic: null, difficulty: 2 })))); expect(q.copy).toBeNull(); expect(q.question!.input).not.toBe("copie"); });
  it("`same` : le même exercice, d'autres nombres à chaque manche", async () => {
    for (const c of jeu.chapitres) { expect(c.suite.length, c.label).toBe(8); expect(new Set(c.suite.map((t) => t.lecon)).size, c.label).toBe(1); }
    const ch = jeu.chapitres.find((c) => ["MULTI_STEP", "ORDER", "MULTIPLE_CHOICE"].includes(c.suite[0]!.spec.type) && new Set(c.suite.map((t) => JSON.stringify(t.vue))).size === 8)!; let v = ouvre(essai(() => ({ topic: ch.id, difficulty: 3, same: "la-question" }))); const vus: number[] = [];
    for (let k = 0; k < 4; k++) { const q = await choisit(v), at = ch.suite.findIndex((t) => JSON.stringify(t.vue) === JSON.stringify(q.question)); expect(at).toBeGreaterThanOrEqual(0); vus.push(at); const r = await A.answerAction({ answer: bonne(ch.suite[at]!.spec), hintsUsed: 0 }); if (!("verdict" in r)) throw new Error("illisible"); expect(r.verdict!.correct).toBe(true); v = r.view!; }
    expect(new Set(vus).size).toBe(4);
  });
  it("une demande inconnue s'annonce au lieu de devenir une question ordinaire", async () => { const v = ouvre(essai(() => ({ topic: null, difficulty: 1, nouvelle: 1 }) as unknown as Demand)); await expect(A.chooseAction("", v.turn, 1)).rejects.toThrow(/nouvelle/); });
  it("Champ des Pièges : une dalle inconnue fait juger une copie, et bien juger fait avancer", async () => {
    A.charge(jeu, { code: "trois-epreuves", moteurs: { m: pieges as unknown as Engine } }); 
    for (let g = 1; g <= 6; g++) { const q = await choisit(A.ouvre("m", "Champ des Pièges", { graine: g }), { pierre: 0 }); expect(q.copy, `graine ${g}`).not.toBeNull(); expect(q.question!.input).toBe("copie"); }
  });
  it("Le Génie : La Question garde son exercice", async () => { A.charge(jeu, { code: "selection", moteurs: { m: genie as unknown as Engine } }); const q = await choisit(A.ouvre("m", "Génie", { graine: 2 }), { question: true }); expect(jeu.chapitres.some((c) => c.suite.some((t) => JSON.stringify(t.vue) === JSON.stringify(q.question)))).toBe(true); });
});
