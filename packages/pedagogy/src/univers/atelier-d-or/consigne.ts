/**
 * Le Changement de consigne. Un vitrail de cinq carreaux à monter ; la teinte d'un carreau choisit la matière de la
 * question. Le maître passe après chaque manche et paie chaque carreau conforme à SA consigne du moment… qui change en
 * cours de route. Il ne passe voir que ceux qui viennent de réussir. À chacun de bâtir un vitrail qui s'adapte.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { lit, mains, podium, stockDe, type Main } from "./etabli";
import { CARREAUX, GALBES, TEINTES, conformes, type Carreau, type Consigne } from "./listes";
import type { Stock } from "./matiere";

export const ConsigneRules = z.object({ rounds: z.int().min(4).max(12).default(8), shortRounds: z.int().min(4).max(8).default(6), every: z.int().min(1).max(4).default(2), tile: z.int().min(1).max(10).default(1), full: z.int().min(0).max(20).default(3) });
type R = z.infer<typeof ConsigneRules>;
export type ConsigneState = { r: R; variant: string; base: Difficulty; stock: Stock; /** Notion derrière chaque teinte. */ teintes: number[]; suite: Consigne[]; round: number; rounds: number; seats: (Main & { vitrail: (Carreau | null)[]; points: number; pleins: number })[]; over: boolean };
export type ConsigneChoice = { case: number; teinte: number; galbe: number };
export type ConsigneView = { round: number; rounds: number; consigne: Consigne; nouvelle: boolean; /** Manches avant le prochain changement ; null : plus aucun. */ reste: number | null; suivante: Consigne | null; teintes: { subject: string; notion: string }[]; vitrail: (Carreau | null)[]; conformes: boolean[]; vitraux: (Carreau | null)[][]; points: number[] };
const a = (s: ConsigneState, round = s.round) => s.suite[Math.floor((round - 1) / s.r.every)]!;

export const consigne: Engine<ConsigneState, ConsigneChoice, ConsigneView, R> = {
  rules: ConsigneRules, variants: ["classique", "annoncee"], seats: { min: 1, max: 12, fill: 4 }, teams: 0,
  stock: () => ({ notions: TEINTES, faits: 0, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, n = Math.ceil(rounds / o.rules.every), teintes = Array.from({ length: TEINTES }, (_, i) => i % stock.notions.length), all: Consigne["k"][] = ["voisines", "sans", "galbe", "bouts", "duo", "milieu"]; let bag: Consigne["k"][] = []; const suite: Consigne[] = [];
    while (suite.length < n) { if (!bag.length) bag = r.shuffle(all); const k = bag.pop()!; if (suite[suite.length - 1]?.k === k) continue; suite.push({ k, n: k === "galbe" || k === "milieu" ? r.int(0, GALBES - 1) : r.int(0, TEINTES - 1) }); }
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock: { ...stock, faits: [], methodes: [] }, teintes: r.shuffle(teintes), suite, round: 1, rounds, seats: mains(o).map((m) => ({ ...m, vitrail: Array.from({ length: CARREAUX }, () => null), points: 0, pleins: 0 })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check: (_s, _i, raw) => ({ case: asIndex(field(raw, "case"), CARREAUX), teinte: asIndex(field(raw, "teinte"), TEINTES), galbe: asIndex(field(raw, "galbe"), GALBES) }),
  demand: (s, _i, c) => ({ topic: s.stock.notions[s.teintes[c.teinte]!]!.topic, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.seats[i]!, c = a(s), any = { case: r.int(0, CARREAUX - 1), teinte: r.int(0, TEINTES - 1), galbe: r.int(0, GALBES - 1) }; if (!lit(me, r)) return any;
    let best = any, top = -1; for (const k of r.shuffle([0, 1, 2, 3, 4])) for (const teinte of r.shuffle([0, 1, 2, 3])) for (const galbe of r.shuffle([0, 1, 2])) { const v = me.vitrail.map((x, j) => (j === k ? { teinte, galbe } : x)), n = conformes(c, v).filter(Boolean).length; if (n > top) { top = n; best = { case: k, teinte, galbe }; } } return best;
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], c = a(s);
    for (const m of moves) {
      const me = s.seats[m.seat]!, x = m.choice; if (!x) continue; if (!hit(m)) { ev.push({ k: "carreau-casse", s: m.seat, to: [m.seat] }); continue; }
      me.vitrail[x.case] = { teinte: x.teinte, galbe: x.galbe }; const n = conformes(c, me.vitrail).filter(Boolean).length, full = n === CARREAUX; me.points += n * s.r.tile + (full ? s.r.full : 0); if (full) me.pleins++;
      ev.push({ k: "carreau", s: m.seat, t: x.case, n }, ...(full ? [{ k: "vitrail-parfait", s: m.seat }] : []));
    }
    if (s.round < s.rounds) { s.round++; if (a(s) !== c && a(s, s.round - 1) !== a(s)) ev.push({ k: "consigne-change", x: a(s).k, n: a(s).n }); return { state: s, events: ev, outcome: null }; }
    s.over = true; return { state: s, events: ev, outcome: podium(s.seats.map((x) => x.points), "vitrail-d-or", "vitrail-vide", (i, k) => 1 + Number(s.seats[i]!.pleins > 0) + Number(k === 1)) };
  },
  view(s, seat) {
    const c = a(s), at = Math.floor((s.round - 1) / s.r.every), next = s.suite[at + 1] ?? null, reste = next ? (at + 1) * s.r.every - s.round + 1 : null, v = seat === null ? [] : s.seats[seat]!.vitrail;
    return { round: s.round, rounds: s.rounds, consigne: { ...c }, nouvelle: s.round > 1 && (s.round - 1) % s.r.every === 0, reste, suivante: s.variant === "annoncee" && next ? { ...next } : null, teintes: s.teintes.map((n) => ({ subject: s.stock.notions[n]!.subject, notion: s.stock.notions[n]!.label })), vitrail: clone(v), conformes: conformes(c, v), vitraux: s.seats.map((x) => clone(x.vitrail)), points: s.seats.map((x) => x.points) };
  },
};
