/**
 * Missions d'Exorcisme (exploration). Huit lieux de la ville, des fléaux de quatre rangs.
 *
 * Chacun choisit où il part. Le rang du lieu fixe la difficulté, le gain et la force de son fléau ;
 * on n'a le droit qu'aux rangs que son niveau ouvre, et le niveau monte avec ce qu'on apaise. Un
 * lieu a plusieurs nœuds : à plusieurs, on les défait plus vite. Un lieu qu'on laisse attendre
 * empire, puis déborde sur la ville. À court de souffle, on passe une manche à l'infirmerie.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { PLACES, together } from "./souffle";

export const MissionsRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7),
  breath: z.int().min(3).max(10).default(5), calm: z.int().min(4).max(30).default(12), /** Manches avant qu'un lieu déborde. */ patience: z.int().min(2).max(6).default(4),
  /** Rangs à apaiser, par lieu ouvert et par manche, pour réussir la tournée. */ quota: z.number().min(0.1).max(1).default(0.26), gain: z.int().min(2).max(20).default(7),
});
type R = z.infer<typeof MissionsRules>;
type Place = { rank: number; knots: number; topic: Topic; wait: number; open: boolean; by: number[] };
type Agent = { breath: number; out: boolean; done: number; points: number; right: number };
export type MissionsState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; places: Place[]; calm: number; calmMax: number; quota: number; cleared: number; agents: Agent[] };
export type MissionsChoice = { at: number } | { rest: true };
export type MissionsView = {
  round: number; rounds: number; calm: number; calmMax: number; quota: number; cleared: number;
  places: { rank: number; knots: number; topic: string; subject: string; wait: number; open: boolean; allowed: boolean }[];
  agents: { breath: number; breathMax: number; out: boolean; points: number; rank: number }[]; rank: number | null;
};
/** Rang d'un joueur : 1 au départ, un de plus tous les trois rangs apaisés. */
const rankOf = (a: Agent) => clamp(1 + Math.floor(a.done / 3), 1, 4);
const allowed = (a: Agent, p: Place) => p.rank <= rankOf(a) + 1;
/** Lieux ouverts à la fois. */
const wanted = (n: number) => clamp(n + 1, 3, 6);
const patience = (s: MissionsState) => (s.variant === "nuit" ? Math.max(2, s.r.patience - 1) : s.r.patience);
function open(s: MissionsState, r: Rng, first = false) {
  const rank = first ? r.pick([1, 1, 2, 2, 3]) : clamp(1 + Math.floor((s.round / s.rounds) * 2.2 + r.next() * 1.8), 1, 4);
  return { rank, knots: clamp(Math.round((0.55 + rank * 0.45) * Math.max(1, s.agents.length / 4)), 1, 20), topic: r.pick(s.topics), wait: patience(s) + r.int(0, 1), open: true, by: [] as number[] };
}

export const missions: Engine<MissionsState, MissionsChoice, MissionsView, R> = {
  rules: MissionsRules, variants: ["jour", "nuit"], seats: { min: 1, max: 40, fill: 3 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    const s: MissionsState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, topics: drawTopics(o.topics, 8, r), places: [], calm: o.rules.calm, calmMax: o.rules.calm, quota: Math.max(3, Math.round(wanted(n) * rounds * o.rules.quota)), cleared: 0, agents: o.seats.map(() => ({ breath: o.rules.breath, out: false, done: 0, points: 0, right: 0 })) };
    const live = new Set(r.shuffle([...PLACES.keys()]).slice(0, wanted(n)));
    s.places = PLACES.map((_, i) => ({ ...open(s, r, true), open: live.has(i) }));
    // il y a toujours de quoi commencer
    const some = [...live][0]!; s.places[some]!.rank = 1; s.places[some]!.knots = 1;
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => !s.agents[i]!.out,
  check(s, i, raw) {
    const a = s.agents[i]!;
    if (field(raw, "rest") === true) { if (a.breath >= s.r.breath && s.places.some((p) => p.open && allowed(a, p))) throw new RuleError("plein-souffle"); return { rest: true }; }
    const at = asIndex(field(raw, "at"), PLACES.length), p = s.places[at]!;
    if (!p.open) throw new RuleError("lieu-calme");
    if (!allowed(a, p)) throw new RuleError("trop-dangereux");
    return { at };
  },
  demand(s, _i, c) { if ("rest" in c) return { topic: null, difficulty: levelOf(s.base - 1) }; const p = s.places[c.at]!; return { topic: p.topic.id, difficulty: levelOf(Math.max(p.rank, s.base - 1)) }; },
  bot(s, i, r) {
    const a = s.agents[i]!, can = s.places.map((p, k) => ({ p, k })).filter((x) => x.p.open && allowed(a, x.p) && x.p.rank < a.breath + 1);
    if (!can.length || (a.breath <= 1 && r.next() < 0.8)) return a.breath < s.r.breath || !s.places.some((p) => p.open && allowed(a, p)) ? { rest: true } : { at: s.places.findIndex((p) => p.open && allowed(a, p)) };
    can.sort((x, y) => x.p.wait - y.p.wait || y.p.rank - x.p.rank);
    return { at: (r.next() < 0.65 ? can[0]! : r.pick(can)).k };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], n = s.agents.length;
    s.agents.forEach((a, i) => { if (a.out) { a.out = false; a.breath = Math.ceil(s.r.breath / 2); ev.push({ k: "retour", s: i }); } });
    for (const m of moves) if (m.choice && "rest" in m.choice) { const a = s.agents[m.seat]!; if (hit(m)) { a.breath = Math.min(s.r.breath, a.breath + 2); a.points += 2; ev.push({ k: "souffle", s: m.seat }); } else ev.push({ k: "souffle-rate", s: m.seat }); }
    s.places.forEach((p, at) => {
      for (const m of moves) {
        if (!m.choice || !("at" in m.choice) || m.choice.at !== at) continue;
        const a = s.agents[m.seat]!;
        if (!hit(m)) { ev.push({ k: "rate", s: m.seat, t: at }); continue; }
        a.right++; a.points += Math.round(p.rank * 3 * m.strength); if (!p.by.includes(m.seat)) p.by.push(m.seat);
        p.knots = Math.max(0, p.knots - 1); ev.push({ k: "noeud", s: m.seat, t: at, n: p.knots });
      }
      // le fléau du lieu frappe tant que personne ne le tient : une seule réussite protège tous ceux qui sont là
      const here = moves.filter((m) => m.choice && "at" in m.choice && m.choice.at === at);
      if (here.length && !here.some(hit)) for (const m of here) { const a = s.agents[m.seat]!; a.breath -= p.rank; ev.push({ k: "blesse", s: m.seat, t: at, n: p.rank }); if (a.breath <= 0) { a.breath = 0; a.out = true; ev.push({ k: "infirmerie", s: m.seat }); } }
    });
    s.places.forEach((p, at) => {
      if (!p.open) return;
      if (p.knots === 0) {
        p.open = false; s.cleared += p.rank; ev.push({ k: "lieu-calme", t: at, n: p.rank });
        for (const i of p.by) { const a = s.agents[i]!, was = rankOf(a); a.done += p.rank; a.points += Math.round((p.rank * s.r.gain * (s.variant === "nuit" ? 1.5 : 1)) / Math.sqrt(p.by.length)); if (rankOf(a) > was) ev.push({ k: "promu", s: i, n: rankOf(a) }); }
      } else if (--p.wait <= 0) {
        // une équipe sur place retient le débordement
        if (moves.some((m) => m.choice && "at" in m.choice && m.choice.at === at && hit(m))) { p.wait = 1; return; }
        s.calm -= p.rank; ev.push({ k: "deborde", t: at, n: p.rank }); if (p.rank < 4) { p.rank++; p.knots++; } p.wait = patience(s);
      }
    });
    s.calm = Math.max(0, s.calm);
    const lost = s.calm === 0, enough = s.cleared >= s.quota, last = s.round >= s.rounds;
    if (lost || last || enough) {
      const won = !lost && enough; ev.push({ k: won ? "tournee-faite" : lost ? "ville-prise" : "nuit-tombee" });
      return { state: s, events: ev, outcome: together(s.agents.map((a) => a.points), won, won ? "tournee-faite" : lost ? "ville-prise" : "quota", (i) => Number(s.calm >= s.calmMax * 0.7) + Number(rankOf(s.agents[i]!) >= 2)) };
    }
    s.round++;
    for (const at of r.shuffle([...PLACES.keys()])) if (s.places.filter((p) => p.open).length < wanted(n) && !s.places[at]!.open && prev.places[at]!.open === false) { s.places[at] = open(s, r); ev.push({ k: "alerte", t: at, n: s.places[at]!.rank }); }
    // jamais une manche sans lieu à la portée de tous
    if (!s.places.some((p) => p.open && p.rank <= 2)) { const at = s.places.findIndex((p) => !p.open); const k = at < 0 ? 0 : at; s.places[k] = { ...open(s, r), rank: 1, knots: 1 }; ev.push({ k: "alerte", t: k, n: 1 }); }
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!;
    return { round: s.round, rounds: s.rounds, calm: s.calm, calmMax: s.calmMax, quota: s.quota, cleared: s.cleared, places: s.places.map((p) => ({ rank: p.rank, knots: p.knots, topic: p.topic.label, subject: p.topic.subject, wait: p.wait, open: p.open, allowed: me ? allowed(me, p) : true })), agents: s.agents.map((a) => ({ breath: a.breath, breathMax: s.r.breath, out: a.out, points: a.points, rank: rankOf(a) })), rank: me ? rankOf(me) : null };
  },
};
