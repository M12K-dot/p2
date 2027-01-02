import { bilan, entier, hasard, jeu, justesDe, manches, paie, refDe, reg, retenir, z, type Socle } from "./commun";
import type { Defi } from "./defis";

const Rules = z.object({ ...manches(7, 4), goal: reg(4, 99, 20), shortGoal: reg(4, 99, 11), quick: reg(0, 10, 2) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; marches: number[]; but: number }; type C = { pile: number };
export type ClassementEclairView = { marches: number[]; but: number; vif: number; calme: boolean; piles: { ask: string; subject: string; cartes: number }[] };
/** Deux piles par manche : la plus courte des deux, puis la plus longue. */
function pile(s: S, k: number) { const l = s.paquet.feuilles.flatMap((x, f) => (x.suite ? [{ f, ...x.suite }] : [])), ordre = hasard({ ...s, round: 0 }, "piles").shuffle(l), at = (j: number) => ordre[((s.round - 1) * 2 + j) % ordre.length]!; return [at(0), at(1)].sort((a, b) => a.items.length - b.items.length)[k]!; }

/** Le Classement éclair : chaque carte bien rangée est une marche ; le plus vif en gagne deux de plus. */
export const classement = jeu<S, C, ClassementEclairView, R>({
  rules: Rules, variants: ["escalier", "sans-faute"], seats: { min: 1, max: 40, fill: 5 },
  cartes: ({ rules, short }) => ({ paires: 8, suites: 2 * (short ? rules.shortRounds : rules.rounds) }),
  setup: (o, _r, b) => ({ ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, marches: o.seats.map(() => 0), but: Math.round((o.short ? o.rules.shortGoal : o.rules.goal) * (o.variant === "sans-faute" ? 1.25 : 1)) }),
  active: (s, i) => s.marches[i]! < s.but,
  check: (_s, _i, raw) => ({ pile: entier(raw, "pile", 0, 1) }),
  dur: (c) => c.pile,
  defi(s, _i, c): Defi {
    const x = pile(s, c.pile), r = hasard(s, "ranger", c.pile); let table = r.shuffle(x.items); if (table.every((t, k) => t === x.items[k])) table = [...table.slice(1), table[0]!];
    return { forme: "ordre", ref: refDe(s, x.f), n: table.length, ask: x.ask, regard: null, table, lectures: [], attendu: x.items.map((t) => table.indexOf(t)), correction: x.items.map((t, k) => `${k + 1}. ${t}`), retenir: retenir(s, x.f) };
  },
  bot: (s, i, r) => ({ pile: r.next() < s.skill[i]! - 0.15 ? 1 : 0 }),
  joue(s, coups, _r, ev) {
    const ok = coups.filter((c) => c.ok && (s.variant !== "sans-faute" || justesDe(c) === c.justes.length)), vif = s.calme ? null : Math.min(...ok.map((c) => c.ms));
    for (const c of coups) if (c.ok && !ok.includes(c)) ev.push({ k: "presque", s: c.s });
    for (const c of ok) { const premier = ok.length > 1 && c.ms === vif, n = paie(justesDe(c) + (premier ? s.rules.quick : 0) + (s.variant === "sans-faute" ? 1 : 0), c); s.marches[c.s] = Math.min(s.but, s.marches[c.s]! + n); ev.push({ k: premier ? "vif" : "monte", s: c.s, n, t: s.marches[c.s]! }); if (s.marches[c.s]! >= s.but) ev.push({ k: "sommet", s: c.s }); }
  },
  finie: (s) => s.marches.every((x) => x >= s.but),
  bilan: (s) => bilan(s, { reason: s.marches.some((x) => x >= s.but) ? "sommet" : "escalier", scores: s.marches, won: (i) => s.marches[i]! >= s.but, exploit: (i) => s.faits[i]! <= s.rounds - 2 }),
  view: (s) => ({ marches: s.marches, but: s.but, vif: s.calme ? 0 : s.rules.quick, calme: s.calme, piles: [0, 1].map((k) => { const x = pile(s, k); return { ask: x.ask, subject: refDe(s, x.f).subject, cartes: x.items.length }; }) }),
});
