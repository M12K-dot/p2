import { bilan, defiToucher, entier, hasard, jeu, justesDe, manches, paie, piocher, refDe, reg, z, type Socle } from "./commun";
import type { Defi } from "./defis";

const Rules = z.object({ ...manches(7, 4), cards: reg(4, 9, 8), one: reg(1, 20, 1), two: reg(1, 20, 2), three: reg(1, 20, 3) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; score: number[] }; type C = { n: number };
export type SonoreView = { score: number[]; cartes: number; chaque: number[]; echo: boolean };

/** Dans quelle langue lire : celle de la leçon, sauf quand la leçon enseigne l'autre langue. */
const anglaise = (f: { generator: string; subject: string }) => /^(ENGLISH|ANGLAIS)/.test(f.subject) || (f.generator.endsWith(".en.v1") && f.subject !== "FRENCH");
/** La Reconnaissance sonore : Tala lit une, deux ou trois lectures ; on touche leurs cartes dans l'ordre entendu. */
export const sonore = jeu<S, C, SonoreView, R>({
  rules: Rules, variants: ["voix", "echo"], seats: { min: 1, max: 40, fill: 5 },
  cartes: ({ rules, short }) => ({ paires: 14 + 3 * (short ? rules.shortRounds : rules.rounds) }),
  setup: (o, _r, b) => ({ ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, score: o.seats.map(() => 0) }),
  check: (_s, _i, raw) => ({ n: entier(raw, "n", 1, 3) }),
  dur: (c) => c.n - 2,
  defi(s, _i, c): Defi {
    const r = hasard(s, "sonore"), poses = piocher(s, r, s.rules.cards, 3, { max: 56 }), k = Math.min(c.n, poses.length), d = defiToucher(s, r, poses, k);
    // « écho » : on touche de la dernière lecture à la première
    const lectures = d.lectures.map((l, i) => (anglaise(refDe(s, poses[i]!.f)) ? { ...l, en: true as const } : l));
    return { ...d, lectures, voix: true, ...(s.variant === "echo" ? { attendu: [...d.attendu].reverse(), correction: [...d.correction].reverse(), effet: "echo" } : {}) };
  },
  bot: (s, i, r) => ({ n: r.next() < s.skill[i]! - 0.3 ? 3 : r.next() < 0.6 ? 2 : 1 }),
  joue(s, coups, _r, ev) { for (const c of coups) if (c.ok) { const j = justesDe(c), n = paie(j * [s.rules.one, s.rules.two, s.rules.three][c.c.n - 1]! + (s.variant === "echo" && c.c.n > 1 ? 1 : 0), c); s.score[c.s]! += n; ev.push({ k: "entend", s: c.s, n, t: j }); } },
  bilan: (s) => bilan(s, { reason: "total", scores: s.score }),
  view: (s) => ({ score: s.score, cartes: s.rules.cards, chaque: [s.rules.one, s.rules.two, s.rules.three], echo: s.variant === "echo" }),
});
