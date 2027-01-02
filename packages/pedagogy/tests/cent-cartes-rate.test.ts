/** La règle du raté, mode par mode : un raté ne lance rien et n'enlève rien, pas même par les autres. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { holdBack, type Engine, type Move } from "../src/univers";
import { MODES, depart, moteur } from "./cent-cartes-sim";

type S = { [k: string]: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
/** Tout ce qui peut monter ou descendre : points, cartes prises, murs, étendards, lampes, couronne. */
const BIENS = ["score", "tourne", "lampes", "pris", "murs", "apport", "marches", "etendards", "coups", "points", "etape", "prises", "a", "champion", "regnes"];
const biens = (s: S, cles = BIENS) => Object.fromEntries(cles.flatMap((k) => (s[k] === undefined ? [] : [[k, structuredClone(s[k])]])));
/** Ce qui appartient au siège 0 (et à son camp). */
const miens = (e: Engine, s: S) => { const c = (i: number) => (e.camp ? e.camp(s, i) : e.teams ? i % 2 : 0), ici = (i: number) => i === 0 || (c(0) !== null && c(i) === c(0)); const par = ["score", "tourne", "pris", "apport", "marches", "coups", "points", "prises"].flatMap((k) => (Array.isArray(s[k]) ? [(s[k] as unknown[]).filter((_, i) => ici(i))] : [])); return [par, e.camp && c(0) === 0 && s.murs, e.camp && c(0) === 0 && !Array.isArray(s.lampes) && s.lampes, s.etendards?.[1], s.a?.map((l: number[]) => l.filter((x) => x === 0).length)]; };
const manche = (e: Engine, s: unknown, n: number, eleves: (boolean | null)[]) => {
  const r = new Rng(4), moves = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i): Move<unknown> => { const c = e.check(s, i, e.bot(s, i, r)), g = eleves[i] === undefined || eleves[i] === null ? 1 : Number(eleves[i]); return { seat: i, choice: c, score: g, strength: g }; });
  const k = holdBack(e, s as never, moves, Array.from({ length: n }, (_, i) => ({ student: eleves[i] != null, real: eleves[i] != null, team: e.teams ? i % 2 : 0 }))), o = e.resolve(s, k.moves, new Rng(5)); return { s: o.state as S, ev: [...k.events, ...o.events], out: o.outcome };
};
const ACTE = (k: string) => !["rate", "retenue", "piege", "qualifie", "repeche-table", "repeche"].includes(k);

describe.each(MODES)("%s : une réponse ratée", (mode) => {
  const e = moteur(mode), n = Math.max(6, e.room?.(6) ?? 6);
  it("l'élève rate, ses alliés sont infaillibles : rien n'avance pour lui ni pour son camp", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 15; seed++) {
      const { s } = depart(e, { seed, seats: n, pupils: 1, variant }), avant = miens(e, s as S), champion = (s as S).champion === 0, r = manche(e, s, n, [false]); if (!r.out && !mode.endsWith("surprise") && !champion) expect(miens(e, r.s), `${variant} ${seed}`).toEqual(avant);
      expect(r.ev.filter((x) => x.s === 0 && ACTE(x.k)), `${variant} ${seed}`).toEqual([]); expect(r.ev.some((x) => x.k === "rate" && x.s === 0)).toBe(true);
    }
  });
  it("si tout le monde rate, rien ne bouge et rien n'est enlevé", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 15; seed++) { const { s } = depart(e, { seed, seats: n, pupils: n, variant }), a = biens(s as S, BIENS.filter((k) => k !== "regnes")), r = manche(e, s, n, Array.from({ length: n }, () => false)); expect(biens(r.s, BIENS.filter((k) => k !== "regnes")), `${variant} ${seed}`).toEqual(a); expect(r.ev.filter((x) => ACTE(x.k))).toEqual([]); }
  });
  it("deux élèves du même bord, l'un juste, l'autre faux : seul le premier agit", () => {
    for (const variant of e.variants) for (let seed = 1; seed <= 15; seed++) { const { s } = depart(e, { seed, seats: n, pupils: n, variant }), r = manche(e, s, n, Array.from({ length: n }, (_, i) => i === 0)), l = r.ev.filter((x) => ACTE(x.k) && x.s !== undefined); expect(l.length, `${variant} ${seed}`).toBeGreaterThan(0); for (const x of l) expect(x.s).toBe(0); }
  });
  it("un raté ne fait jamais baisser ce qu'on a déjà, tout au long d'une partie", () => {
    for (let seed = 1; seed <= 6; seed++) { let s: unknown = depart(e, { seed, seats: n, pupils: n }).s; const r = new Rng(seed); for (let t = 0; t < 20; t++) { const ok = Array.from({ length: n }, () => r.next() < 0.5), o = manche(e, s, n, ok), a = s as S, b = o.s; for (const k of ["score", "marches", "lampes", "apport", "pris", "points", "prises", "coups"]) if (Array.isArray(a[k])) (a[k] as number[]).forEach((x, i) => expect(b[k][i], `${k} ${i}`).toBeGreaterThanOrEqual(x)); s = o.s; if (o.out) break; } }
  });
});
