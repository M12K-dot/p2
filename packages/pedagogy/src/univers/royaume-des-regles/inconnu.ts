/**
 * Le Jeu inconnu. Personne ne dit ce qu'il faut faire.
 *
 * Chacun a un petit plateau et pose une pièce par manche. Quatre lanternes disent seulement combien de
 * pièces sont au bon endroit pour le but du jour, le même pour tous. On cherche en essayant, et en
 * regardant les lanternes des autres. Quatre lanternes : le but est trouvé.
 */
import { RuleError, drawTopics, type Topic } from "../moteur";
import { bilan, mode, nombre, range, sujet, z, type Base, type Sujet } from "./commun";
import { BUTS, COTE, FORMES, PIECES, type But } from "./listes";

const Rules = z.object({ rounds: z.int().min(4).max(18).default(12), shortRounds: z.int().min(3).max(14).default(9), lanterne: z.int().min(1).max(20).default(4), trouve: z.int().min(5).max(80).default(24), avance: z.int().min(0).max(10).default(2) });
type R = z.infer<typeof Rules>;
type Pose = { at: number; p: number; n: number };
type Atelier = { cases: (number | null)[]; poses: Pose[]; fini: number | null };
export type InconnuState = Base & { r: R; but: number; topics: Topic[]; at: Atelier[] };
export type InconnuChoice = { at: number; p: number };
export type InconnuView = { sujets: Sujet[]; cases: (number | null)[]; poses: Pose[]; lanternes: number | null; mine: boolean; brume: boolean; autres: { cases: (number | null)[]; lanternes: number | null; fini: number | null }[]; but: But | null };

/** Combien de lanternes ce plateau allume pour ce but. */
export function lanternes(b: But, cases: readonly (number | null)[]): number {
  return Math.max(...FORMES[b.forme]!.map((cible) => { const p = cible.map((i) => cases[i]).filter((x): x is number => x !== null && x !== undefined); return b.meme ? Math.max(...PIECES.map((_, k) => p.filter((x) => x === k).length)) : p.length; }));
}
/** Les buts que ses propres essais n'ont pas écartés. */
export function encorePossibles(poses: readonly Pose[]): number[] {
  return BUTS.map((_, i) => i).filter((i) => { const c: (number | null)[] = Array(COTE * COTE).fill(null); return poses.every((x) => { c[x.at] = x.p; return x.n < 0 || lanternes(BUTS[i]!, c) === x.n; }); });
}
const allumees = (s: InconnuState, i: number) => (s.variant === "brume" && s.at[i]!.poses.length % 2 === 1 && s.at[i]!.fini === null ? null : lanternes(BUTS[s.but]!, s.at[i]!.cases));

export const inconnu = mode<InconnuState, InconnuChoice, InconnuView, R>({
  rules: Rules, variants: ["classique", "brume"], seats: { min: 1, max: 24, fill: 3 },
  setup: (o, r, b) => ({ ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, but: r.int(0, BUTS.length - 1), topics: drawTopics(o.topics, PIECES.length, r), at: o.seats.map(() => ({ cases: Array(COTE * COTE).fill(null) as null[], poses: [], fini: null })) }),
  active: (s, i) => s.at[i]!.fini === null,
  check(s, i, raw) { const at = nombre(raw, "at", 0, COTE * COTE - 1), p = nombre(raw, "p", 0, PIECES.length - 1); if (s.at[i]!.cases[at] === p) throw new RuleError("deja-la"); return { at, p }; },
  demand: (s, _i, c) => ({ topic: s.topics[c.p]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.at[i]!, all = range(COTE * COTE).flatMap((at) => PIECES.flatMap((_, p) => (me.cases[at] === p ? [] : [{ at, p }])));
    if (r.next() > 0.35 + s.ia[i]! * 0.6) return r.pick(all.filter((c) => me.cases[c.at] === null).length ? all.filter((c) => me.cases[c.at] === null) : all);
    // il essaie ce qui avancerait le plus, en moyenne, sur les buts encore possibles
    const buts = encorePossibles(me.poses), worth = (c: InconnuChoice) => { const next = [...me.cases]; next[c.at] = c.p; return buts.reduce((a, b) => a + lanternes(BUTS[b]!, next) ** 2, 0) + r.next() * 0.5; };
    return all.map((c) => ({ c, v: worth(c) })).sort((a, b) => b.v - a.v)[0]!.c;
  },
  play(s, coups, _r, ev, last) {
    for (const { seat, c } of coups) {
      const me = s.at[seat]!; me.cases[c.at] = c.p; me.poses.push({ ...c, n: 0 });
      const n = lanternes(BUTS[s.but]!, me.cases); if (n === 4) me.fini = s.round; const vu = allumees(s, seat); me.poses.at(-1)!.n = vu ?? -1;
      ev.push({ k: "pose", s: seat, t: c.at, n: vu ?? -1, x: PIECES[c.p]! }); if (n === 4) ev.push({ k: "but-trouve", s: seat });
    }
    if (!last && s.at.some((x) => x.fini === null)) return null;
    ev.push({ k: "but-dit", n: s.but });
    return bilan(s, { reason: s.at.some((x) => x.fini !== null) ? "but-trouve" : "but-inconnu", won: (i) => s.at[i]!.fini !== null, scores: s.at.map((x) => lanternes(BUTS[s.but]!, x.cases) * s.r.lanterne + (x.fini === null ? 0 : s.r.trouve + (s.rounds - x.fini) * s.r.avance)) });
  },
  view(s, i) {
    const me = s.at[i ?? 0]!;
    return { sujets: s.topics.map(sujet), cases: [...me.cases], poses: i === null ? [] : me.poses.map((x) => ({ ...x })), lanternes: i === null || me.poses.length ? allumees(s, i ?? 0) : 0, mine: i !== null, brume: s.variant === "brume", autres: s.at.map((x, k) => ({ cases: [...x.cases], lanternes: x.poses.length ? allumees(s, k) : 0, fini: x.fini })), but: s.over || me.fini !== null ? { ...BUTS[s.but]! } : null };
  },
});
