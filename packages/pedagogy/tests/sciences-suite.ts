import { describe, expect, it } from "vitest";
import { LabSpec, arcadeKey, generate, grade, idealLab, isLab, labView, type Instance } from "../src";
import { SCIENCES, SCIENCE_NAMES } from "../src/arcade/sciences";
import { idealBoard, isBoardType, wrongBoard } from "./board-answers";

const N = Number(process.env.SCI_SEEDS ?? 60), D = [1, 2, 3] as const;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export const sampleAnswer = (s: Any): string => (isLab(s) ? idealLab(s) : isBoardType(s.type) ? idealBoard(s) : s.type === "ORDER" ? s.expected.join(",") : (() => { throw new Error(s.type); })());
/** Une réponse bien formée mais fausse. */
function wrong(s: Any): string {
  if (s.type === "ORDER") return [...s.expected].reverse().join(",");
  if (!isLab(s)) return wrongBoard(s);
  const x = idealLab(s);
  switch (s.type) {
    case "PLACE": { const v = x.split(";").map((p) => p.split("=")); if (s.reuse && v.length === 1) return `${v[0]![0]}=${s.chips.find((c) => c.id !== v[0]![1])!.id}`; if (v.length === 1) return `${v[0]![0]}=${s.chips.find((c) => !v[0]![1]!.split(",").includes(c.id))?.id ?? ""}`; const vals = v.map((p) => p[1]!); const i = vals.findIndex((q) => q !== vals[0]); if (i > 0) [vals[0], vals[i]] = [vals[i]!, vals[0]!]; else vals[0] = s.chips.find((c) => c.id !== vals[0])!.id; return v.map((p, k) => `${p[0]}=${vals[k]}`).join(";"); }
    case "GAUGE": return s.gauges.map((g) => (g.expected > g.n / 2 ? 0 : g.n)).join(";");
    case "VECT": return x.split(";").map((p) => { const [a, b] = p.split(",").map(Number); return `${-a!},${-b! + (a === 0 && b === 0 ? 1 : 0)}`; }).join(";");
    case "PLOT": return s.expected.map((k, i) => (s.given[i] ? k : k > s.n / 2 ? 0 : s.n)).join(",");
    case "BALANCE": return s.expected.map((k, i) => (i === 0 ? (k === s.max ? k - 1 : k + 1) : k)).join(",");
    case "COUNT": return s.items.map((i) => (i.given ? i.expected : i.expected === i.max ? i.min : i.max)).join(",");
    case "MOLECULE": return s.palette.includes("C") ? "C00|" === x ? "O00|" : "C00|" : "O00|";
    case "CIRCUIT": return "";
    case "LEVER": return s.chips.map((c) => `${c.id}=${s.given[0]!.pos > 0 ? s.arm : -s.arm}`).join(",");
    case "OPTIC": return `${s.img.x};${-s.img.h}`;
    case "ANGLE": return String((s.expected + 180) % 360);
    case "WAVE": return s.mode === "loops" ? String(s.loops === 1 ? 2 : 1) : s.shift === undefined ? `${s.amp};${s.per + 1}` : `${s.amp};${s.per + 1};0`;
    case "LEVELS": return s.expected.split(">").reverse().join(">");
    case "LOGIC": { const n = s.net.length; for (const g of s.palette) { const t = Array(n).fill(g).join(","); const r = grade(s, t) as Any; if (r.correct === false) return t; } return ""; }
    case "MOVES": { const a = s.moves.find((m) => !s.expected.split(",").every((e) => e === m.id))!; return a.id; }
    case "LAB": { const g = s.answer; return String(g.expected > g.n / 2 ? 0 : g.n); }
    case "PTABLE": return s.expected.map((z) => (z === 1 ? 2 : z - 1)).join(",");
    case "CELLS": return [...s.expected].map((c) => (c === "1" ? "0" : "1")).join("");
  }
}
const KEEP = new Set(["type", "id", "at", "stroke", "fill", "tone", "d", "skin", "kind", "style", "mode", "expected", "start", "wires", "a", "b", "color", "arm", "join", "ends", "net", "table", "palette", "edges"]);
const texts = (i: Instance): string[] => {
  const out: string[] = [];
  const walk = (x: unknown): void => { if (typeof x === "string") out.push(x); else if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (!KEEP.has(k)) walk(v); };
  walk([i.statement, i.question, i.solution, i.hints, i.spec]);
  return out;
};
const BAD = /undefined|NaN(?!O)|Infinity|\[object|\+ −|− −|\+ \+|--|\bnull\b|  \+|\s$|  /;
const FRENCH = /\b(le|la|les|est|une|des|du|combien|donne|calcule|quel|quelle|pour|avec|dans|ou|et|vaut|sur|règle|trace)\b/i;
const strip = (s: Any): string => JSON.stringify(s, (k, v) => (["label", "why", "pic", "xTitle", "yTitle", "scale", "f", "name", "names", "unit", "centre", "xUnit", "yUnit", "labels", "options", "xs", "start", "target", "edges", "items"].includes(k) ? undefined : v));

/** Le lot se partage entre plusieurs fichiers, que vitest lance en parallèle. */
export const suite = (part: number, of: number) => describe.each(SCIENCE_NAMES.filter((_, k) => k % of === part).map((n) => [n] as const))("%s", (name) => {
  it("réponse juste acceptée, réponse fausse refusée, deux langues d'accord, textes propres", { timeout: 60_000 }, () => {
    expect(SCIENCES[name].fr).not.toBe(""); expect(SCIENCES[name].en).not.toMatch(/[éèêàç]/);
    for (const d of D) {
      const seen = new Set<string>();
      for (let k = 0; k < N; k++) {
        const seed = 1 + k * 7919, at = `${name} d${d} graine ${seed}`;
        const fr = generate(arcadeKey(name, "fr"), seed, d), en = generate(arcadeKey(name, "en"), seed, d);
        for (const [i, l] of [[fr, "fr"], [en, "en"]] as const) {
          const good = grade(i.spec, sampleAnswer(i.spec), l) as Any, bad = grade(i.spec, wrong(i.spec), l) as Any;
          expect(good.correct, `${at} : bonne réponse refusée ${JSON.stringify(good)}`).toBe(true);
          expect(bad.correct ?? false, `${at} : mauvaise réponse acceptée ${wrong(i.spec)}`).toBe(false);
          expect(i.hints.length, at).toBeGreaterThan(0); expect(i.solution.length, at).toBeGreaterThan(0);
          for (const t of texts(i)) expect(t, at).not.toMatch(BAD);
          if (isLab(i.spec)) { const v = JSON.stringify(labView(i.spec)); for (const w of ['"expected"', '"why"', '"pit"', '"tol"', '"also"', '"img"']) expect(v, `${at} : ${w} envoyé au navigateur`).not.toContain(w); expect(LabSpec.safeParse(i.spec).success).toBe(true); }
        }
        expect(strip(fr.spec), `${at} : les deux langues ne posent pas le même problème`).toBe(strip(en.spec));
        for (const t of texts(en)) { expect(t, at).not.toMatch(FRENCH); expect(t.replace(/[Éé]déa|Hervé/g, ""), at).not.toMatch(/[éèêàçùôîœ«»]/); }
        seen.add(fr.statement + JSON.stringify(fr.spec));
      }
      expect(seen.size, `${name} d${d} : trop peu de variantes`).toBeGreaterThanOrEqual(6);
    }
  });
});
