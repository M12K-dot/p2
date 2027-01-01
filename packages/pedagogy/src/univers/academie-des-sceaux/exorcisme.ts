/**
 * Exorcisme (combat, coopératif). Des fléaux arrivent l'un après l'autre devant le cercle.
 *
 * Personne ne dit leur nature : ils la trahissent par des signes, et chaque signe est commun à deux
 * natures. Lire en révèle un de plus à toute l'équipe ; frapper avec un sceau renseigne aussi. Le bon
 * sceau frappe double et étourdit le fléau ; celui qu'il avale le nourrit. Un sceau est lié à un
 * sujet : choisir son sceau, c'est choisir sa question. Le cercle rompu, ou l'aube, et c'est perdu.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Topic } from "../moteur";
import { N, answerTo, effect, possible, signsOf, together, type Tried } from "./souffle";

export const ExorcismeRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7),
  plagues: z.int().min(2).max(5).default(3), shortPlagues: z.int().min(1).max(3).default(2),
  /** Vie d'un fléau, par joueur. */
  toughness: z.number().min(8).max(60).default(26), power: z.int().min(5).max(20).default(10),
  accord: z.number().min(1).max(2).default(1.25), aura: z.number().min(1).max(2).default(1.4),
  /** Cercle de protection, par joueur. */
  circle: z.number().min(1).max(8).default(3), feed: z.int().min(0).max(20).default(5), /** Ce qu'une attaque enlève au cercle, par joueur. */ assault: z.number().min(0.1).max(2).default(0.5),
});
type R = z.infer<typeof ExorcismeRules>;
type Plague = { nature: number; hp: number; max: number; signs: number[]; tried: Tried[]; changed: boolean };
type Agent = { points: number; aura: boolean; right: number; reads: number };
export type ExorcismeState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; plagues: Plague[]; at: number; circle: number; circleMax: number; agents: Agent[] };
export type ExorcismeChoice = { seal: number } | { read: true };
export type ExorcismeView = {
  round: number; rounds: number; seals: { topic: string; subject: string }[]; at: number; total: number; hp: number; max: number;
  signs: number[]; hidden: number; tried: Tried[]; possible: number[]; /** Nature des fléaux déjà apaisés. */ past: number[]; circle: number; circleMax: number;
  agents: { points: number; aura: boolean }[];
};
const cur = (s: ExorcismeState) => s.plagues[s.at]!;

export const exorcisme: Engine<ExorcismeState, ExorcismeChoice, ExorcismeView, R> = {
  rules: ExorcismeRules, variants: ["clair", "brume", "changeant"], seats: { min: 1, max: 40, fill: 3 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, count = o.short ? o.rules.shortPlagues : o.rules.plagues, order = r.shuffle([0, 1, 2, 3, 4]), hp = Math.round(n * o.rules.toughness * (1 + 0.3 * Math.max(0, 1 - 3 / n))), circle = Math.round(2 + n * o.rules.circle);
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, N, r), at: 0, circle, circleMax: circle,
      plagues: Array.from({ length: count }, (_, i) => { const nature = order[i % N]!, signs = r.shuffle(signsOf(nature)); return { nature, hp, max: hp, signs: o.variant === "brume" ? [] : signs.slice(0, 1), tried: [], changed: false }; }),
      agents: o.seats.map(() => ({ points: 0, aura: false, right: 0, reads: 0 })),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    if (field(raw, "read") === true) { if (cur(s).signs.length >= 2) throw new RuleError("deja-lu"); return { read: true }; }
    return { seal: asIndex(field(raw, "seal"), N) };
  },
  demand: (s, _i, c) => ("read" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.topics[c.seal]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const p = cur(s), can = possible(p.signs, p.tried);
    if (can.length > 1 && p.signs.length < 2 && r.next() < (i % 2 ? 0.55 : 0.3)) return { read: true };
    return { seal: answerTo(r.pick(can.length ? can : [0, 1, 2, 3, 4])) };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], p = cur(s), n = s.agents.length;
    const reads = moves.filter((m) => m.choice && "read" in m.choice), good = reads.filter(hit);
    for (const m of reads) if (hit(m)) { const a = s.agents[m.seat]!; a.aura = true; a.reads++; a.points += 4; ev.push({ k: "lit", s: m.seat }); } else ev.push({ k: "lit-rate", s: m.seat });
    if (good.length) { const next = signsOf(p.nature).find((x) => !p.signs.includes(x)); if (next !== undefined) { p.signs.push(next); ev.push({ k: "signe", n: next }); } }
    let stunned = false;
    for (let seal = 0; seal < N; seal++) {
      const here = moves.filter((m) => m.choice && "seal" in m.choice && m.choice.seal === seal), ok = here.filter(hit), eff = effect(seal, p.nature);
      if (ok.length >= 2) ev.push({ k: "accord", t: seal, n: ok.length });
      for (const m of here) {
        const a = s.agents[m.seat]!;
        // un sceau raté s'éteint dans la main : rien ne part, rien ne se perd
        if (!hit(m)) { ev.push({ k: "sceau-brise", s: m.seat, t: seal }); continue; }
        const d = Math.round(s.r.power * m.strength * eff * (ok.length >= 2 ? s.r.accord : 1) * (a.aura ? s.r.aura : 1));
        a.aura = false; a.right++; a.points += d; p.hp -= d;
        ev.push({ k: eff === 2 ? "frappe-juste" : eff === 1 ? "frappe" : "frappe-avalee", s: m.seat, t: seal, n: d });
      }
      if (ok.length) {
        if (!p.tried.some((t) => t.seal === seal)) p.tried.push({ seal, eff });
        if (eff === 2) stunned = true;
        if (eff === 0.5 && p.hp > 0) { p.hp = Math.min(p.max, p.hp + s.r.feed); ev.push({ k: "nourri", n: s.r.feed }); }
      }
    }
    let done = false, won = false;
    if (p.hp <= 0) {
      p.hp = 0; for (const m of moves) if (hit(m)) s.agents[m.seat]!.points += 6;
      ev.push({ k: "apaise", t: p.nature, n: s.at + 1 });
      if (s.at + 1 >= s.plagues.length) done = won = true;
      else { s.at++; s.circle = Math.min(s.circleMax, s.circle + Math.ceil(n / 2)); ev.push({ k: "arrive", n: s.at + 1 }); }
    } else {
      if (!stunned) { const d = Math.max(1, Math.round(n * s.r.assault)); s.circle -= d; ev.push({ k: "assaut", n: d }); } else ev.push({ k: "etourdi" });
      if (s.variant === "changeant" && !p.changed && p.hp <= p.max / 2) { p.changed = true; p.nature = (p.nature + 2) % N; p.signs = [signsOf(p.nature)[s.round % 2]!]; p.tried = []; ev.push({ k: "change" }); }
    }
    s.circle = Math.max(0, s.circle);
    if (!done && s.circle === 0) { done = true; ev.push({ k: "cercle-rompu" }); }
    if (!done && s.round >= s.rounds) { done = true; ev.push({ k: "aube" }); }
    if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    const mean = s.agents.reduce((x, a) => x + a.points, 0) / n;
    return { state: s, events: ev, outcome: together(s.agents.map((a) => a.points), won, won ? "apaises" : s.circle === 0 ? "cercle-rompu" : "aube", (i) => Number(s.circle >= s.circleMax / 2) + Number(s.agents[i]!.points >= mean * 0.8)) };
  },
  view(s) {
    const p = cur(s);
    return { round: s.round, rounds: s.rounds, seals: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), at: s.at, total: s.plagues.length, hp: p.hp, max: p.max, signs: [...p.signs], hidden: 2 - p.signs.length, tried: clone(p.tried), possible: possible(p.signs, p.tried), past: s.plagues.slice(0, s.at).map((x) => x.nature), circle: s.circle, circleMax: s.circleMax, agents: s.agents.map((a) => ({ points: a.points, aura: a.aura })) };
  },
};
