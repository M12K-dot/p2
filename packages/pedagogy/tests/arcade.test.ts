import { beforeEach, describe, expect, it } from "vitest";
import { BASE_NAMES, VARIANT_NAMES, arcadeKey, generate, grade, type AnswerSpec, type Difficulty, type Instance } from "../src";
import { ORACLES, eq, ev } from "./arcade-oracle";
import { idealBoard, isBoardType, valueBoard, wrongBoard } from "./board-answers";

/** Plus de mille essais d'un seul tenant : on laisse le lanceur répondre entre deux, même sur une machine chargée. */
beforeEach(() => new Promise<void>((r) => setImmediate(r)));

const SEEDS = Number(process.env.ARCADE_SEEDS ?? 150);
const D = [1, 2, 3] as const;
const seeds = Array.from({ length: SEEDS }, (_, k) => 1 + k * 7919);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** Réponse parfaite, telle que l'élève la taperait. */
function ideal(s: Any): Any {
  if (isBoardType(s.type)) return idealBoard(s);
  switch (s.type) {
    case "NUMERIC": return s.expected;
    case "ROOT_SET": return s.expected.join(" ; ");
    case "MULTIPLE_CHOICE": return s.correct;
    case "ORDER": return s.expected.join(",");
    case "POINT": return `${s.x};${s.y}`;
    case "EXPRESSION": return s.expected;
    case "MULTI_STEP": return Object.fromEntries(s.parts.map((p: Any) => [p.id, ideal(p.spec)]));
    default: throw new Error(s.type);
  }
}
/** Réponse plausible mais fausse, partout. */
function wrong(s: Any): Any {
  if (isBoardType(s.type)) return wrongBoard(s);
  switch (s.type) {
    case "NUMERIC": return String(Math.round(ev(s.expected)) + 1013);
    case "ROOT_SET": return "1013";
    case "MULTIPLE_CHOICE": return s.options.find((o: Any) => o.id !== s.correct).id;
    case "ORDER": return [...s.expected].reverse().join(",");
    case "EXPRESSION": return "x + 987654";
    case "POINT": return `${s.x === 6 ? -6 : s.x + 1};${s.y}`;
    default: return Object.fromEntries(s.parts.map((p: Any) => [p.id, wrong(p.spec)]));
  }
}
/** Valeur attendue par le moteur, mise en nombres pour la comparer à l'oracle. */
function value(s: Any): Any {
  if (isBoardType(s.type)) return valueBoard(s);
  switch (s.type) {
    case "NUMERIC": return ev(s.expected);
    case "ROOT_SET": return new Set(s.expected.map((x: string) => ev(x)));
    case "ORDER": return s.expected;
    case "POINT": return [s.x, s.y];
    case "EXPRESSION": return [s.expected];
    case "MULTI_STEP": return s.parts.map((p: Any) => value(p.spec));
    default: return s.correct;
  }
}
const agree = (o: Any, v: Any): boolean =>
  o === "ok" ? true
    : typeof o === "number" ? typeof v === "number" && eq(o, v)
    : o instanceof Set ? v instanceof Set && o.size === v.size && [...o].every((x) => [...v].some((y) => eq(x, y)))
    : Array.isArray(o) ? Array.isArray(v) && o.length === v.length && o.every((x, k) => (typeof x === "string" ? x === v[k] : eq(x, v[k])))
    : false;
const texts = (i: Instance): string[] => {
  const out: string[] = [];
  const walk = (x: unknown): void => { if (typeof x === "string") out.push(x); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === "object") Object.values(x).forEach(walk); };
  walk([i.statement, i.question, i.solution, i.hints, i.figure ?? "", i.spec.type === "MULTI_STEP" ? i.spec.parts.map((p) => p.label) : "", (i.spec as Any).options ?? ""]);
  return out;
};
const BAD = /undefined|NaN|Infinity|\[object|\+ −|− −|\+ \+|\(1x|(?<![\d.,/^])1x(?!\d)|--|\bnull\b|  \+|\s$/;
const FRENCH = /\b(le|la|les|est|une|des|du|combien|donne|calcule|quel|quelle|pour|avec|dans|ou|et|vaut)\b/i;

it("chaque type de question a son oracle, et aucun oracle n'est orphelin", () => {
  expect(Object.keys(ORACLES).sort()).toEqual([...BASE_NAMES].sort());
});

// Les variantes (cartes mémo, étapes) n'ont pas d'oracle ici : memos.test.ts vérifie leur contenu.
describe.each([...BASE_NAMES, ...VARIANT_NAMES].map((n) => [n] as const))("%s", (name) => {
  it("réponse confirmée par un calcul indépendant, réponse juste acceptée, réponse fausse refusée", { timeout: 20_000 }, () => {
    const seen = new Map<Difficulty, Set<string>>(D.map((d) => [d, new Set<string>()]));
    for (const d of D) for (const seed of name in ORACLES ? seeds : seeds.slice(0, 60)) {
      const at = `${name} d${d} graine ${seed}`;
      const en = generate(arcadeKey(name, "en"), seed, d), fr = generate(arcadeKey(name, "fr"), seed, d);
      const o = name in ORACLES ? ORACLES[name]!(en, d) : "ok";
      if (!agree(o, value(en.spec))) expect.fail(`${at} : ${en.statement} | ${en.question}\n  moteur ${JSON.stringify(value(en.spec))} / oracle ${JSON.stringify(o instanceof Set ? [...o] : o)}`);
      if (!agree(value(en.spec) instanceof Set || typeof value(en.spec) !== "string" ? value(en.spec) : "ok", value(fr.spec))) expect.fail(`${at} : le français et l'anglais diffèrent`);
      for (const [i, l] of [[en, "en"], [fr, "fr"]] as const) {
        const good = grade(i.spec as AnswerSpec, ideal(i.spec), l);
        if (good.status !== "graded" || !good.correct || good.score !== 1) expect.fail(`${at} ${l} : bonne réponse refusée ${JSON.stringify(ideal(i.spec))} → ${JSON.stringify(good)}`);
        const bad = grade(i.spec as AnswerSpec, wrong(i.spec), l);
        if (bad.status === "graded" && bad.correct) expect.fail(`${at} ${l} : mauvaise réponse acceptée ${JSON.stringify(wrong(i.spec))}`);
        for (const t of texts(i)) if (BAD.test(t)) expect.fail(`${at} ${l} : écriture douteuse « ${t} » (${BAD.exec(t)![0]})`);
        if (i.solution.length === 0 || i.hints.length === 0) expect.fail(`${at} ${l} : sans correction ou sans indice`);
        if (new Set(i.solution).size !== i.solution.length) expect.fail(`${at} ${l} : correction répétée ${i.solution.join(" / ")}`);
      }
      for (const t of texts(en)) if (FRENCH.test(t) || /[éèàùçœ]/.test(t.replace(/Édéa|Hervé/g, ""))) expect.fail(`${at} : du français en anglais « ${t} »`);
      seen.get(d)!.add(JSON.stringify([en.statement, en.question, en.spec, en.figure]));
    }
    for (const d of D) expect(seen.get(d)!.size, `variété niveau ${d}`).toBeGreaterThanOrEqual(6);
  });
  it("même graine, même question", () => {
    for (const d of D) expect(generate(arcadeKey(name, "fr"), 42, d)).toEqual(generate(arcadeKey(name, "fr"), 42, d));
  });
});
