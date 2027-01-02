/**
 * Les Guerres de guildes (deux camps). Trois ponts de corde relient les deux forteresses. Chaque manche, on
 * choisit un pont et une troupe : le bélier enfonce le bouclier, le bouclier arrête le cerf-volant, le
 * cerf-volant survole le bélier. Le camp qui pèse le plus sur un pont y avance son étendard. Le calendrier
 * des rafales est affiché dès le départ : ces jours-là, un pont compte double.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { clamp, clone, drawTopics, hit, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { carnet, cent, finRang, mieux, nombre, noter, parTete, regard, sujets, val, type Apport, type Carnet, type Enseigne, type Sujet } from "./commun";

export const GuerresRules = z.object({
  rounds: z.int().min(5).max(13).default(8), shortRounds: z.int().min(4).max(8).default(5), reach: z.int().min(2).max(6).default(3), edge: z.number().min(1).max(3).default(1.5), gate: z.int().min(0).max(10).default(2), gusts: z.int().min(0).max(5).default(2), worn: z.number().min(0.2).max(1).default(0.62),
});
type R = z.infer<typeof GuerresRules>;
export const PONTS = 3, TROUPES = 3;
/** La troupe `a` a-t-elle l'avantage sur `b` ? */
export const bat = (a: number, b: number) => (a + 1) % TROUPES === b;
export type GuerresState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; c: Carnet; team: number[]; ens: Enseigne[]; /** Place de l'étendard : vers +reach, le camp 0 avance. */ pont: number[]; rafales: { round: number; pont: number }[]; sujets: Topic[]; vu: number[][]; /** Un camp sans élève face à des élèves arrive fatigué de la route. */ usure: number[] };
export type GuerresChoice = { pont: number; troupe: number };
export type GuerresView = { round: number; rounds: number; reach: number; gate: number; sujets: Sujet[]; ens: Enseigne[]; team: number[]; pont: number[]; rafales: { round: number; pont: number }[]; /** La troupe la plus vue de chaque camp sur chaque pont, à la dernière manche ; -1 : aucune. */ vu: number[][]; scores: number[]; mine: number | null };
const marque = (s: GuerresState) => [0, 1].map((t) => sum(s.pont.map((p) => { const x = t === 0 ? p : -p; return x > 0 ? x + (x >= s.r.reach ? s.r.gate : 0) : 0; })));
const sujet = (s: GuerresState, p: number) => s.sujets[(p + s.round * 3) % s.sujets.length]!;
export const guerres: Engine<GuerresState, GuerresChoice, GuerresView, R> = {
  rules: GuerresRules, variants: ["pleine-vue", "fumee"], seats: { min: 1, max: 60, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), g = regard(o), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, team = o.seats.map((x) => x.team);
    const of = (t: number) => { const c = g.sieges.flatMap((x, i) => (x && team[i] === t ? [x.cite] : [])); return c.length ? c.sort((a, b) => c.filter((x) => x === b).length - c.filter((x) => x === a).length)[0]! : null; }, a = of(0) ?? r.int(0, 5), b0 = of(1) ?? (a + r.int(1, 5)) % 6, b = b0 === a ? (a + 1) % 6 : b0;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, c: carnet(o.seats.length), team, ens: [g.cites[a]!.ens, g.cites[b]!.ens], pont: [0, 0, 0], rafales: r.shuffle(Array.from({ length: rounds - 1 }, (_, i) => i + 2)).slice(0, o.rules.gusts).sort((x, y) => x - y).map((round) => ({ round, pont: r.int(0, 2) })), sujets: drawTopics(o.topics, 10, r), vu: [0, 1, 2].map(() => [-1, -1]), usure: [0, 1].map((t) => (o.seats.some((x) => x.team === 1 - t && !x.bot) && !o.seats.some((x) => x.team === t && !x.bot) ? o.rules.worn : 1)) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, shares: (s, a, b) => s.team[a] === s.team[b],
  check: (_s, _i, raw) => ({ pont: nombre(raw, "pont", PONTS), troupe: nombre(raw, "troupe", TROUPES) }),
  demand: (s, _i, c) => ({ topic: sujet(s, c.pont).id, difficulty: s.base }),
  bot(s, i, r) { const t = s.team[i]!, gust = s.rafales.find((x) => x.round === s.round)?.pont, pont = mieux([0, 1, 2], (p) => { const x = t === 0 ? s.pont[p]! : -s.pont[p]!; return (x >= s.r.reach ? -1 : x === s.r.reach - 1 ? 1 : 0.6) + (gust === p ? 1 : 0) + r.next() * 1.6; }, r), foe = s.vu[pont]![1 - t]!; return { pont, troupe: foe >= 0 && r.next() < 0.55 ? (foe + 2) % 3 : r.int(0, 2) }; },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = []; noter(s.c, moves, () => true, ev); const ok = moves.filter((m) => m.choice && hit(m)), double = s.rafales.find((x) => x.round === s.round)?.pont;
    for (const m of ok) ev.push({ k: "charge", s: m.seat, t: m.choice!.pont, n: m.choice!.troupe, o: s.team[m.seat]! });
    for (let p = 0; p < PONTS; p++) {
      const side = [0, 1].map((t) => { const ms = ok.filter((m) => s.team[m.seat] === t && m.choice!.pont === p), by = [0, 1, 2].map((k) => sum(ms.filter((m) => m.choice!.troupe === k).map(val))), top = Math.max(...by); return { w: sum(by) * parTete(s.team, t, 3) * s.usure[t]!, main: top > 0 ? by.indexOf(top) : -1 }; });
      s.vu[p] = side.map((x) => x.main); const [a, b] = side as [typeof side[0], typeof side[0]], fa = a.w * (a.main >= 0 && b.main >= 0 && bat(a.main, b.main) ? s.r.edge : 1), fb = b.w * (a.main >= 0 && b.main >= 0 && bat(b.main, a.main) ? s.r.edge : 1);
      if (!a.w && !b.w) continue; if (Math.abs(fa - fb) < 0.05) { ev.push({ k: "pont-nul", t: p }); continue; }
      const win = fa > fb ? 0 : 1, was = s.pont[p]!, step = double === p ? 2 : 1; s.pont[p] = clamp(was + (win === 0 ? step : -step), -s.r.reach, s.r.reach); ev.push({ k: "pont", t: p, o: win, n: cent(Math.abs(s.pont[p]! - was)) });
      if (Math.abs(s.pont[p]!) === s.r.reach && Math.abs(was) < s.r.reach) ev.push({ k: "porte", t: p, o: win });
    }
    const m = marque(s);
    if (s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    const tie = m[0] === m[1], out = finRang(s.c, m, (i) => s.team[i]!, 1, "ponts-tenus");
    const end: Outcome = tie ? { won: false, reason: "ponts-egaux", results: out.results.map((x) => ({ ...x, won: false, rank: 1, stars: 1 as const })) } : out; return { state: s, events: ev, outcome: end };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, reach: s.r.reach, gate: s.r.gate, sujets: sujets([0, 1, 2].map((p) => sujet(s, p))), ens: s.ens, team: [...s.team], pont: [...s.pont], rafales: s.rafales.map((x) => ({ ...x })), vu: s.vu.map((x) => (s.variant === "fumee" ? x.map(() => -1) : [...x])), scores: marque(s), mine: seat === null ? null : s.team[seat]! }),
};
export const apportGuerres = (s: GuerresState, i: number): Apport[] => [{ k: "effort", i: 0, n: s.c.justes[i]! }];
