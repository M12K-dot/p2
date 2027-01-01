import { bilan, entier, hasard, jeu, ligne, manches, paie, piocher, reg, refDe, retenir, z, type Socle } from "./commun";
import type { Defi } from "./defis";
import { heurte } from "./paquet";

/** Combien de cartes on peut oser cueillir. */
export const CUEILLETTES = [2, 3, 4] as const;
const Rules = z.object({ ...manches(7, 4), two: reg(1, 20, 2), three: reg(1, 20, 4), four: reg(1, 30, 7) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; score: number[] }; type C = { n: number };
export type InterditeView = { score: number[]; pieges: number; cartes: number; gains: { n: number; points: number }[] };
const pieges = (s: Socle) => (s.variant === "deux-pieges" ? 2 : 1), points = (s: S, n: number) => [s.rules.two, s.rules.three, s.rules.four][n - 2]! + (s.variant === "deux-pieges" ? 1 : 0);

/** La Carte interdite : des cartes disent vrai, une ment. On cueille autant qu'on ose, sans toucher le piège. */
export const interdite = jeu<S, C, InterditeView, R>({
  rules: Rules, variants: ["un-piege", "deux-pieges"], seats: { min: 1, max: 40, fill: 6 },
  cartes: ({ rules, short }) => ({ paires: 12 + 5 * (short ? rules.shortRounds : rules.rounds) }),
  setup: (o, _r, b) => ({ ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, score: o.seats.map(() => 0) }),
  check: (_s, _i, raw) => ({ n: entier(raw, "n", 2, 4) }),
  dur: (c) => c.n - 3,
  defi(s, _i, c): Defi {
    // tous ont les mêmes cartes, quoi qu'ils osent
    const r = hasard(s, "interdite"), k = pieges(s), poses = piocher(s, r, 4 + k, 4 + k, { max: 50 });
    const mentent = new Map<number, string>();
    for (const i of r.shuffle(poses.map((_, j) => j))) { if (mentent.size >= k) break; const x = poses[i]!, fausses = s.paquet.feuilles[x.f]!.paires.filter((y) => !heurte(x, y)); if (fausses.length) mentent.set(i, r.pick(fausses.filter((y) => y.carte.length <= 60).length ? fausses.filter((y) => y.carte.length <= 60) : fausses).carte); }
    const cartes = poses.map((x, i) => ({ t: mentent.has(i) ? `${x.lu} → ${mentent.get(i)}` : ligne(x), ok: !mentent.has(i), x })), faux = cartes.filter((x) => !x.ok), n = Math.min(c.n, cartes.length - faux.length);
    return { forme: "cueillir", ref: refDe(s, (faux[0] ?? cartes[0]!).x.f), n, ask: null, regard: null, table: cartes.map((x) => x.t), lectures: [], attendu: cartes.map((x) => Number(x.ok)), correction: faux.map((y) => `${y.t} ✗ ${ligne(y.x)} ✓`), retenir: retenir(s, (faux[0] ?? cartes[0]!).x.f) };
  },
  bot: (s, i, r) => ({ n: r.next() < s.skill[i]! - 0.2 ? 4 : r.next() < 0.5 ? 3 : 2 }),
  joue(s, coups, _r, ev) { for (const c of coups) if (c.ok) { const n = paie(points(s, c.c.n), c); s.score[c.s]! += n; ev.push({ k: "cueille", s: c.s, n, t: c.c.n }); } const d = coups.find((c) => c.defi)?.defi; if (d?.correction[0]) ev.push({ k: "piege", x: d.correction[0].split(" ✗ ")[0]! }); },
  bilan: (s) => bilan(s, { reason: "total", scores: s.score }),
  view: (s) => ({ score: s.score, pieges: pieges(s), cartes: 4 + pieges(s), gains: CUEILLETTES.map((n) => ({ n, points: points(s, n) })) }),
});
