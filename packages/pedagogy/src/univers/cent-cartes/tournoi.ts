import { bilan, defiToucher, hasard, jeu, justesDe, manches, oui, paie, piocher, rang, reg, regarde, z, type Socle } from "./commun";
import type { Defi } from "./defis";

const Rules = z.object({ ...manches(6, 4), first: reg(3, 9, 4), last: reg(4, 12, 12), look: reg(3, 20, 7), glance: reg(10, 100, 50), keep: reg(30, 90, 60) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; finale: boolean[]; points: number[]; etape: number[]; temps: number[]; repeches: number[] }; type C = { bref: boolean };
export type TournoiMemoireView = { finale: boolean[]; points: number[]; etape: number[]; repeches: number[]; cartes: number; tailles: number[]; /** Manches après lesquelles on qualifie. */ portes: number[]; restent: number };
/** La taille du plateau grandit à chaque manche, du premier au dernier. */
const taille = (s: S, m: number) => Math.round(s.rules.first + ((s.rules.last - s.rules.first) * (m - 1)) / Math.max(1, s.rounds - 1));
const portes = (s: Socle) => rang(s.rounds).map((k) => k + 1).filter((m) => m % 2 === 0 && m < s.rounds), suivants = (s: S, n: number) => Math.max(2, Math.ceil((n * s.rules.keep) / 100));

/** Le Tournoi de mémoire : des plateaux de plus en plus grands. Après une qualification manquée, on joue le tableau des repêchés. */
export const tournoiMemoire = jeu<S, C, TournoiMemoireView, R>({
  rules: Rules, variants: ["repechage", "direct"], seats: { min: 1, max: 40, fill: 8 },
  cartes: ({ rules, short }) => ({ paires: 16 + 5 * (short ? rules.shortRounds : rules.rounds) }),
  setup: (o, _r, b) => ({ ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, finale: o.seats.map(() => true), points: o.seats.map(() => 0), etape: o.seats.map(() => 0), temps: o.seats.map(() => 0), repeches: [] }),
  check: (_s, _i, raw) => ({ bref: oui(raw, "bref") }),
  dur: (c) => (c.bref ? 1 : 0),
  defi(s, _i, c): Defi {
    const r = hasard(s, "tournoi"), n = taille(s, s.round), poses = piocher(s, r, n, n >= 8 ? 3 : 2, { max: 42 }), d = defiToucher(s, r, poses, n >= 8 ? 3 : 2);
    return { ...d, regard: { cartes: d.table, ms: regarde(s, s.rules.look * (0.6 + n / 14) * (c.bref ? s.rules.glance / 100 : 1)) }, table: d.table.map(() => "") };
  },
  bot: (s, i, r) => ({ bref: r.next() < s.skill[i]! - 0.45 }),
  joue(s, coups, _r, ev) {
    const n = taille(s, s.round);
    for (const c of coups) { s.temps[c.s]! += c.ms; if (c.ok) { const p = paie((justesDe(c) * n * (c.c.bref ? 3 : 2)) / 4, c); s.points[c.s]! += p; s.etape[c.s]! += p; ev.push({ k: "plateau", s: c.s, n: p, t: justesDe(c) }); } }
    if (!portes(s).includes(s.round)) return;
    const ordre = (l: number[]) => l.sort((a, b) => s.etape[b]! - s.etape[a]! || s.points[b]! - s.points[a]! || (s.calme ? 0 : s.temps[a]! - s.temps[b]!) || a - b), dedans = ordre(rang(s.finale.length).filter((i) => s.finale[i])), garde = dedans.slice(0, suivants(s, dedans.length));
    // un élève qui n'a rien réussi pendant deux manches ne prend la place de personne
    const dehors = ordre(rang(s.finale.length).filter((i) => !s.finale[i])), sauve = s.variant === "repechage" && dehors.length && s.etape[dehors[0]!]! > s.etape[garde.at(-1)!]! ? dehors[0]! : null;
    s.repeches = sauve === null ? [] : [sauve]; s.finale = s.finale.map((_, i) => garde.includes(i) || i === sauve); s.etape = s.etape.map(() => 0);
    for (const i of garde) ev.push({ k: "qualifie", s: i }); for (const i of dedans.slice(garde.length)) ev.push({ k: "repeche-table", s: i }); if (sauve !== null) ev.push({ k: "repeche", s: sauve });
  },
  bilan(s) { const l = rang(s.points.length).sort((a, b) => Number(s.finale[b]) - Number(s.finale[a]) || (s.finale[a] ? s.etape[b]! - s.etape[a]! : 0) || s.points[b]! - s.points[a]! || a - b), rangs = s.points.map((_, i) => l.indexOf(i) + 1); return bilan(s, { reason: "finale", scores: s.points, rangs, won: (i) => s.finale[i]! && s.points[i]! > 0, exploit: (i) => rangs[i] === 1 }); },
  view: (s) => ({ finale: s.finale, points: s.points, etape: s.etape, repeches: s.repeches, cartes: taille(s, s.round), tailles: rang(s.rounds).map((k) => taille(s, k + 1)), portes: portes(s), restent: suivants(s, s.finale.filter(Boolean).length) }),
});
