/**
 * Scènes « en situation » et étapes de quête. Pour travailler un lot :
 *   NOTIONS=p-chute,p-choc npx vitest run tests/sciences-cas.test.ts
 *   NOTIONS=p-chute SHOW=1 npx vitest run tests/sciences-cas.test.ts   (montre un tirage de chaque scène)
 *   QUESTS=puits SHOW=1 npx vitest run tests/sciences-cas.test.ts
 */
import { describe, expect, it } from "vitest";
import { arcadeKey, generate, grade } from "../src";
import { SCIENCE_NAMES, SCI_QUESTS, casOf, type ScienceName } from "../src/arcade/sciences";
import { sampleAnswer } from "./sample-answer";
import { breathe, check, deeper } from "./sciences-suite";

const only = process.env.NOTIONS?.split(",").filter(Boolean), quests = process.env.QUESTS?.split(",").filter(Boolean), some = !!(only || quests);
/** Pour un lot, le jeu de base de chaque notion se relit avec ses scènes. */
const bases = only ? SCIENCE_NAMES.filter((n) => only.includes(n)) : [];
const scenes = SCIENCE_NAMES.filter((n) => n.startsWith("cas-") && (!some || only?.some((o) => casOf(o as ScienceName).includes(n))));
const steps = SCIENCE_NAMES.filter((n) => n.startsWith("quete-sc-") && (!some || quests?.some((q) => n.startsWith(`quete-sc-${q}-`))));
const N = Number(process.env.CAS_SEEDS ?? 14);
const show = (n: ScienceName) => { if (process.env.SHOW) for (const d of [1, 2, 3] as const) { const g = generate(arcadeKey(n, "fr"), 7, d), e = generate(arcadeKey(n, "en"), 7, d); console.log(`${n} N${d}\n  ${g.statement} ${g.question}\n  ${e.statement} ${e.question}\n  = ${(grade(g.spec, sampleAnswer(g.spec), "fr") as { expected: string }).expected}\n  ${g.solution.join(" / ")}\n  indices : ${g.hints.join(" / ")}`); } };

if (only) it("chaque notion du lot a ses scènes", () => { expect(only.filter((n) => casOf(n as ScienceName).length < Number(process.env.MIN ?? 3))).toEqual([]); });
describe.each([...bases, ...scenes, ...steps].map((n) => [n] as const))("%s", (name) => {
  it("se joue, se corrige, et change de profondeur", { timeout: 60_000 }, async () => { await breathe(); check(name, N); if (name.startsWith("cas-")) deeper(name); show(name); });
});
it("quêtes : cinq étapes, des classes connues, deux langues", () => { for (const q of Object.values(SCI_QUESTS)) { expect(q.notions.length).toBe(5); expect(Object.keys(q.classes).length).toBeGreaterThan(0); expect(q.pitch[1]).not.toMatch(/[éèêàç]/); } });
