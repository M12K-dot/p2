/**
 * Techniques Maudites (combat, chacun pour soi). Trois techniques tirées au sort, chacune forte
 * et chacune avec son prix.
 *
 * On choisit une technique et un adversaire ; tout le monde frappe en même temps. Le prix est
 * toujours écrit : de la vie, un tour d'attente, un sujet imposé, pas d'indice. La frappe simple ne
 * coûte rien et sert à respirer. À terre, on passe une manche, puis on revient. Le plus de points gagne.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { FORCE, TECHS, alone, type Tech } from "./souffle";

export const TechniquesRules = z.object({
  rounds: z.int().min(4).max(14).default(9), shortRounds: z.int().min(3).max(8).default(6), life: z.int().min(6).max(30).default(12), back: z.int().min(3).max(20).default(8),
  strike: z.int().min(1).max(6).default(3), down: z.int().min(0).max(40).default(10),
});
type R = z.infer<typeof TechniquesRules>;
type Agent = { life: number; out: boolean; techs: { id: Tech; topic: Topic }[]; last: number | null; /** Usages de la montée. */ climbs: number; bound: boolean; salt: number; dealt: number; downs: number; points: number };
export type TechniquesState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; agents: Agent[] };
/** `tech` : 0 à 2 ; -1 : la frappe simple. */
export type TechniquesChoice = { tech: number; on: number };
export type TechniquesView = {
  round: number; rounds: number; lifeMax: number; strike: number;
  agents: { life: number; out: boolean; bound: boolean; points: number; downs: number; techs: { id: Tech; topic: string; subject: string; force: number; ready: boolean }[] }[];
};
const force = (a: Agent, k: number): number => { const t = a.techs[k]!.id; return t === "echo" && a.last === k ? 8 : t === "dernier" && a.life <= 4 ? 11 : t === "montee" ? 3 + 2 * a.climbs : FORCE[t]; };
const ready = (a: Agent, k: number) => !a.bound && !(a.techs[k]!.id === "sel" && a.salt > 0);

export const techniques: Engine<TechniquesState, TechniquesChoice, TechniquesView, R> = {
  rules: TechniquesRules, variants: ["trois", "cinq"], seats: { min: 2, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), k = o.variant === "cinq" ? 5 : 3;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, agents: o.seats.map(() => { const topics = drawTopics(o.topics, k, r); return { life: o.rules.life, out: false, techs: r.shuffle(TECHS).slice(0, k).map((id, i) => ({ id, topic: topics[i]! })), last: null, climbs: 0, bound: false, salt: 0, dealt: 0, downs: 0, points: 0 }; }) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => !s.agents[i]!.out,
  check(s, i, raw) {
    const a = s.agents[i]!, t = field(raw, "tech"), tech = t === -1 ? -1 : asIndex(t, a.techs.length), on = asIndex(field(raw, "on"), s.agents.length);
    if (on === i) throw new RuleError("soi-meme");
    if (s.agents[on]!.out && s.agents.some((x, k) => k !== i && !x.out)) throw new RuleError("deja-a-terre");
    if (tech >= 0 && !ready(a, tech)) throw new RuleError(a.bound ? "serment" : "sel-froid");
    return { tech, on };
  },
  demand: (s, i, c) => (c.tech < 0 ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.agents[i]!.techs[c.tech]!.topic.id, difficulty: s.base }),
  bot(s, i, r) {
    const a = s.agents[i]!, up = s.agents.map((_, k) => k).filter((k) => k !== i && !s.agents[k]!.out), pool = up.length ? up : s.agents.map((_, k) => k).filter((k) => k !== i);
    const low = [...pool].sort((x, y) => s.agents[x]!.life - s.agents[y]!.life)[0]!, on = r.next() < 0.35 ? low : r.pick(pool);
    const able = a.techs.map((_, k) => k).filter((k) => ready(a, k) && !(a.techs[k]!.id === "brule-vie" && a.life <= 2) && !(a.techs[k]!.id === "pari" && a.life <= 4));
    if (!able.length || r.next() < 0.15) return { tech: -1, on };
    able.sort((x, y) => force(a, y) - force(a, x));
    return { tech: r.next() < 0.6 ? able[0]! : r.pick(able), on };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    s.agents.forEach((a, i) => { if (a.out) { a.out = false; a.life = s.r.back; ev.push({ k: "debout", s: i }); } });
    const took = s.agents.map(() => 0), by = s.agents.map(() => [] as { seat: number; d: number }[]), wasBound = prev.agents.map((a) => a.bound);
    const guard = new Set(moves.flatMap((m) => (m.choice && m.choice.tech >= 0 && hit(m) && prev.agents[m.seat]!.techs[m.choice.tech]!.id === "sel" ? [m.seat] : [])));
    const blow = (seat: number, on: number, d: number, x: string) => { const real = guard.has(on) ? Math.ceil(d / 2) : d; took[on]! += real; by[on]!.push({ seat, d: real }); s.agents[seat]!.dealt += real; s.agents[seat]!.points += real; ev.push({ k: "technique", s: seat, o: on, n: real, x }); };
    const mirrors: { seat: number; on: number; strength: number }[] = [];
    for (const m of moves) {
      const c = m.choice; if (!c) continue;
      const a = s.agents[m.seat]!, id = c.tech < 0 ? null : a.techs[c.tech]!.id, power = c.tech < 0 ? s.r.strike : force(prev.agents[m.seat]!, c.tech), ok = hit(m);
      a.salt = Math.max(0, a.salt - 1);
      // le prix se paie que l'on réussisse ou non
      if (id === "brule-vie") { a.life -= 2; ev.push({ k: "prix", s: m.seat, n: 2, x: id }); }
      if (id === "serment") a.bound = true;
      if (id === "sel") a.salt = 1;
      if (id === "montee") a.climbs = ok ? a.climbs + 1 : 0;
      a.last = c.tech < 0 ? null : c.tech;
      if (!ok) { ev.push({ k: "technique-ratee", s: m.seat, x: id ?? "frappe" }); if (id === "pari") { a.life -= 4; ev.push({ k: "prix", s: m.seat, n: 4, x: id }); } continue; }
      if (id === "miroir") { mirrors.push({ seat: m.seat, on: c.on, strength: m.strength }); continue; }
      if (id === "silence" && m.strength < m.score) { blow(m.seat, c.on, 2, id); continue; }
      blow(m.seat, c.on, Math.max(1, Math.round(power * m.strength)), id ?? "frappe");
      if (id === "sel") ev.push({ k: "garde", s: m.seat });
    }
    // le miroir rend ce qu'il a pris, une fois tous les coups connus
    const seen = [...took]; for (const m of mirrors) blow(m.seat, m.on, Math.max(2, Math.min(9, Math.round(seen[m.seat]! * m.strength))), "miroir");
    s.agents.forEach((a, i) => {
      if (wasBound[i]) a.bound = false;
      a.life -= took[i]!;
      if (a.life > 0) return;
      a.life = 0; a.out = true; a.bound = false; ev.push({ k: "a-terre", s: i });
      const most = Math.max(0, ...by[i]!.map((x) => x.d));
      for (const x of by[i]!) { s.agents[x.seat]!.points += Math.round(s.r.down / by[i]!.length); if (x.d === most) s.agents[x.seat]!.downs++; }
    });
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: alone(s.agents.map((a) => a.points), "dernier-gong", (i) => Number(s.agents[i]!.downs > 0) + Number(!s.agents[i]!.out)) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view: (s) => ({ round: s.round, rounds: s.rounds, lifeMax: s.r.life, strike: s.r.strike, agents: s.agents.map((a) => ({ life: a.life, out: a.out, bound: a.bound, points: a.points, downs: a.downs, techs: a.techs.map((t, k) => ({ id: t.id, topic: t.topic.label, subject: t.topic.subject, force: force(a, k), ready: ready(a, k) })) })) }),
};
