import { describe, expect, it } from "vitest";
import { LabSpec, arcadeKey, generate, grade, idealLab, isLab, labView, type Instance } from "../src";
import { NOTION_NAMES, SCIENCES, isLettres, type ScienceName } from "../src/arcade/sciences";
import { wrongLab as wrong } from "./lab-answers";
import { sampleAnswer } from "./sample-answer";

const N = Number(process.env.SCI_SEEDS ?? 60), D = [1, 2, 3] as const;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const KEEP = new Set(["type", "id", "at", "stroke", "fill", "tone", "d", "skin", "kind", "style", "mode", "expected", "start", "wires", "a", "b", "color", "arm", "join", "ends", "net", "table", "palette", "edges"]);
const texts = (i: Instance): string[] => {
  const out: string[] = [];
  const walk = (x: unknown): void => { if (typeof x === "string") out.push(x); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (!KEEP.has(k)) walk(v); };
  walk([i.statement, i.question, i.solution, i.hints, i.spec]);
  return out;
};
const BAD = /undefined|NaN(?!O)|Infinity|\[object|\+ −|− −|\+ \+|--|\bnull\b|  \+|\s$|  /;
const FRENCH = /\b(le|la|les|est|une|des|du|combien|donne|calcule|quel|quelle|pour|avec|dans|ou|et|vaut|sur|règle|trace)\b/i;
const strip = (s: Any): string => JSON.stringify(s, (k, v) => (["label", "why", "pic", "xTitle", "yTitle", "scale", "f", "name", "names", "unit", "centre", "xUnit", "yUnit", "labels", "options", "xs", "start", "target", "edges", "items", "text", "lines"].includes(k) ? undefined : v));

/** Laisse vitest rendre compte entre deux essais longs. */
export const breathe = () => new Promise<void>((r) => setImmediate(r));
/** Contrôle un type de jeu sur `n` tirages par niveau, dans les deux langues. */
export function check(name: ScienceName, n: number) {
  // français, histoire… du CM2 : la langue de l'exercice ne change pas avec celle demandée
  const lettres = isLettres(name) || /^(cas-)?fre-/.test(name); // le cours de français de Class 6 a ses phrases en français
  expect(SCIENCES[name]!.fr).not.toBe(""); if (!lettres) expect(SCIENCES[name]!.en).not.toMatch(/[éèêàç]/);
  for (const d of D) {
    const seen = new Set<string>();
    for (let k = 0; k < n; k++) {
      const seed = 1 + k * 7919, at = `${name} d${d} graine ${seed}`;
      const fr = generate(arcadeKey(name, "fr"), seed, d), en = generate(arcadeKey(name, "en"), seed, d);
      for (const [i, l] of [[fr, "fr"], [en, "en"]] as const) {
        const good = grade(i.spec, sampleAnswer(i.spec), l) as Any, bad = grade(i.spec, wrong(i.spec), l) as Any;
        expect(good.correct, `${at} : bonne réponse refusée ${JSON.stringify(good)}`).toBe(true);
        expect(bad.correct ?? false, `${at} : mauvaise réponse acceptée ${wrong(i.spec)}`).toBe(false);
        expect(i.hints.length, at).toBeGreaterThan(0); expect(i.solution.length, at).toBeGreaterThan(0);
        for (const t of texts(i)) expect(lettres ? t.replace(/<!--|-->|\bi--;/g, "x").replace(/\bnull hypothes[ie]s/g, "x") : t, at).not.toMatch(BAD); // une balise de commentaire et « i--; » sont du code
        if (isLab(i.spec)) { const v = JSON.stringify(labView(i.spec)); for (const w of ['"expected":', '"why":', '"pit":', '"tol":', '"also":', '"img":']) expect(v, `${at} : ${w} envoyé au navigateur`).not.toContain(w); expect(LabSpec.safeParse(i.spec).success).toBe(true); }
      }
      expect(strip(fr.spec), `${at} : les deux langues ne posent pas le même problème`).toBe(strip(en.spec));
      if (!lettres) for (const t of texts(en)) { expect(t, at).not.toMatch(FRENCH); expect(t.replace(/[Éé]déa|Hervé/g, ""), at).not.toMatch(/[éèêàçùôîœ«»]/); }
      seen.add(fr.statement + JSON.stringify(fr.spec));
    }
    expect(seen.size, `${name} d${d} : trop peu de variantes`).toBeGreaterThanOrEqual(Math.min(6, n / 2));
  }
}
/** Une scène change vraiment d'un niveau à l'autre : la même phrase avec d'autres nombres ne compte pas. */
export function deeper(name: ScienceName) {
  const shape = (d: 1 | 2 | 3) => { const g = generate(arcadeKey(name, "fr"), 1, d); return `${g.statement} ${g.question} ${isLab(g.spec) ? g.spec.type : ""}`.replace(/\d[\d\s,]*/g, "#"); };
  const [a, b, z] = [shape(1), shape(2), shape(3)];
  expect(a, `${name} : niveaux 1 et 2 identiques`).not.toBe(b); expect(b, `${name} : niveaux 2 et 3 identiques`).not.toBe(z);
}

/** Les notions se partagent entre plusieurs fichiers, que vitest lance en parallèle. */
export const suite = (part: number, of: number) => describe.each(NOTION_NAMES.filter((_, k) => k % of === part).map((n) => [n] as const))("%s", (name) => {
  it("réponse juste acceptée, réponse fausse refusée, deux langues d'accord, textes propres", { timeout: 60_000 }, async () => { await breathe(); check(name, N); });
});
