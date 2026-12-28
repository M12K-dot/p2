/**
 * Les Défenses (combat, chacun pour soi). L'automate est derrière cinq boucliers, un par sujet.
 *
 * À chaque manche, chaque bouclier change de forme, et la forme impose la façon de répondre :
 * ranger, ordonner, régler, calculer ou construire. On perce, ou on observe : on voit alors les
 * prochaines formes, et le coup suivant porte plus. Un bouclier tombe quand il a pris assez de
 * coups ; son éclat va à l'agent qui l'a le plus abîmé. Une fois tous les boucliers tombés, un
 * dernier tir au cœur, que chaque éclat renforce.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type AnswerShape, type Topic } from "./moteur";

export const DefensesRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(6),
  shields: z.int().min(3).max(5).default(5), shortShields: z.int().min(2).max(4).default(3),
  /** Solidité d'un bouclier, par agent. Un guerrier compte pour moitié (`HELP`) : seul élève, deux coups justes ouvrent un bouclier. */
  toughness: z.number().min(2).max(20).default(7.5), damage: z.int().min(5).max(20).default(10),
  study: z.number().min(0.1).max(1).default(0.5), studyMax: z.int().min(1).max(3).default(2),
  shard: z.int().min(5).max(80).default(30), core: z.int().min(5).max(60).default(20),
});
type R = z.infer<typeof DefensesRules>;
type Shield = { topic: Topic; hp: number; max: number; shape: AnswerShape; next: AnswerShape; dealt: number[]; owner: number | null };
type Agent = { points: number; shards: number; study: number; sees: boolean };
export type DefensesState = { r: R; variant: string; kind: number; base: Difficulty; round: number; rounds: number; core: boolean; shields: Shield[]; agents: Agent[] };
export type DefensesChoice = { at: number } | { study: true } | { core: true };
export type DefensesView = {
  kind: number; round: number; rounds: number; core: boolean;
  shields: { topic: string; subject: string; hp: number; max: number; shape: AnswerShape | null; next: AnswerShape | null; owner: number | null; mine: number }[];
  agents: { points: number; shards: number; study: number; full: boolean }[];
};
/** Un guerrier attend qu'un élève réussisse (`holdBack`) : il pèse moins qu'un élève dans la solidité des boucliers. */
const HELP = 0.5;
const up = (s: DefensesState) => s.shields.map((_, i) => i).filter((i) => s.shields[i]!.owner === null);
/** Une forme possible pour ce sujet, différente de la précédente dès qu'il y en a plusieurs. */
const roll = (t: Topic, last: AnswerShape | null, r: Rng): AnswerShape => { const p = t.shapes.filter((x) => x !== last); return r.pick(p.length ? p : t.shapes); };

export const defenses: Engine<DefensesState, DefensesChoice, DefensesView, R> = {
  rules: DefensesRules, variants: ["classique", "voile"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), k = o.short ? o.rules.shortShields : o.rules.shields, hp = Math.max(o.rules.damage, Math.round(sum(o.seats.map((x) => (x.bot ? HELP : 1))) * o.rules.toughness));
    return {
      r: o.rules, variant: o.variant, kind: o.week % 4, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, core: false,
      shields: drawTopics(o.topics, k, r).map((topic) => { const shape = roll(topic, null, r); return { topic, hp, max: hp, shape, next: roll(topic, shape, r), dealt: o.seats.map(() => 0), owner: null }; }),
      agents: o.seats.map(() => ({ points: 0, shards: 0, study: 0, sees: false })),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (s.core) return { core: true };
    if (field(raw, "study") === true) { if (s.agents[i]!.study >= s.r.studyMax) throw new RuleError("deja-pret"); return { study: true }; }
    const at = asIndex(field(raw, "at"), s.shields.length);
    if (s.shields[at]!.owner !== null) throw new RuleError("deja-brise");
    return { at };
  },
  demand: (s, _i, c) => ("core" in c ? { topic: null, difficulty: levelOf(s.base + 1) } : "study" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.shields[c.at]!.topic.id, shape: s.shields[c.at]!.shape, difficulty: s.base }),
  bot(s, i, r) {
    if (s.core) return { core: true };
    const a = s.agents[i]!, open = up(s);
    if (a.study === 0 && s.round < s.rounds - 1 && r.next() < 0.18) return { study: true };
    // reste sur le bouclier où il mène, sinon le plus entamé
    const lead = open.filter((x) => s.shields[x]!.dealt[i]! > 0).sort((x, y) => s.shields[y]!.dealt[i]! - s.shields[x]!.dealt[i]!)[0];
    return { at: lead !== undefined && r.next() < 0.75 ? lead : r.pick(open) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.core) {
      for (const m of moves) if (m.choice && hit(m)) { const a = s.agents[m.seat]!, d = Math.round(s.r.core * m.strength * (1 + a.shards) * (1 + s.r.study * a.study)); a.points += d; ev.push({ k: "coeur", s: m.seat, n: d }); } else if (m.choice) ev.push({ k: "coeur-rate", s: m.seat });
      const won = ev.some((e) => e.k === "coeur");
      return { state: s, events: ev, outcome: end(s, won) };
    }
    for (const m of moves) if (m.choice && "study" in m.choice) {
      const a = s.agents[m.seat]!;
      if (hit(m)) { a.study = Math.min(s.r.studyMax, a.study + 1); a.sees = true; a.points += 3; ev.push({ k: "observe", s: m.seat }); } else ev.push({ k: "observe-rate", s: m.seat });
    } else if (m.choice) s.agents[m.seat]!.sees = false;
    s.shields.forEach((sh, at) => {
      if (sh.owner !== null) return;
      const here = moves.filter((m) => m.choice && "at" in m.choice && m.choice.at === at), order = [...here].sort((a, b) => b.strength - a.strength || a.seat - b.seat);
      for (const m of order) {
        const a = s.agents[m.seat]!;
        if (!hit(m)) { a.study = 0; ev.push({ k: "ricochet", s: m.seat, t: at }); continue; }
        const d = Math.round(s.r.damage * m.strength * (1 + s.r.study * a.study)); a.study = 0;
        sh.dealt[m.seat]! += d; sh.hp = Math.max(0, sh.hp - d); a.points += d;
        ev.push({ k: "perce", s: m.seat, t: at, n: d });
      }
      if (sh.hp === 0) {
        const top = Math.max(...sh.dealt), heads = sh.dealt.map((d, i) => ({ d, i })).filter((x) => x.d === top);
        // à égalité, l'éclat va à qui en a le moins, puis au sort : jamais au plus rapide
        const few = Math.min(...heads.map((x) => s.agents[x.i]!.shards)), who = r.pick(heads.filter((x) => s.agents[x.i]!.shards === few)).i;
        sh.owner = who; s.agents[who]!.shards++; s.agents[who]!.points += s.r.shard;
        ev.push({ k: "eclat", s: who, t: at });
      }
    });
    for (const sh of s.shields) if (sh.owner === null) { sh.shape = sh.next; sh.next = roll(sh.topic, sh.shape, r); }
    if (!up(s).length) { s.core = true; s.round++; s.rounds = s.round; ev.push({ k: "coeur-ouvert" }); return { state: s, events: ev, outcome: null }; }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, false) };
    s.round++; ev.push({ k: "formes" });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const sees = seat !== null && s.agents[seat]!.sees;
    return {
      kind: s.kind, round: s.round, rounds: s.rounds, core: s.core,
      shields: s.shields.map((x) => ({ topic: x.topic.label, subject: x.topic.subject, hp: x.hp, max: x.max, owner: x.owner, mine: seat === null ? 0 : x.dealt[seat]!, shape: s.variant === "voile" && !sees ? null : x.shape, next: sees ? x.next : null })),
      agents: s.agents.map((a) => ({ points: a.points, shards: a.shards, study: a.study, full: a.study >= s.r.studyMax })),
    };
  },
};

function end(s: DefensesState, open: boolean): Outcome {
  const ranks = ranked(s.agents.map((a) => a.points));
  return { won: open, reason: open ? "coeur-atteint" : "boucliers-debout", results: s.agents.map((a, i) => { const won = open && ranks[i] === 1; return { seat: i, won, rank: ranks[i]!, score: a.points, stars: (won ? clamp(1 + Math.min(2, a.shards), 1, 3) : open && a.shards > 0 ? 1 : 0) as 0 | 1 | 2 | 3 }; }) };
}
