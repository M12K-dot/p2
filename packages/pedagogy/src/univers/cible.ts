/**
 * La Cible (combat, coopératif). Toute l'équipe contre un automate d'entraînement.
 *
 * Cinq points faibles, un sujet chacun. L'automate annonce celui qu'il garde. Viser ensemble
 * le même point fait un tir groupé. Un point brisé enlève un pouvoir à l'automate ; le ressort,
 * au centre, ne s'ouvre qu'après deux points brisés et prend double dégât. Chaque dégât est
 * aussi une prime pour l'agent. La cloche sonne après la dernière manche : l'automate s'échappe.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "./moteur";

export const CibleRules = z.object({
  rounds: z.int().min(4).max(12).default(8), shortRounds: z.int().min(3).max(8).default(5),
  /** Vie de l'automate par agent et par manche. Plus haut : plus dur. */
  toughness: z.number().min(2).max(12).default(6.9),
  damage: z.int().min(5).max(20).default(10), group: z.number().min(1).max(2).default(1.4),
  cover: z.int().min(1).max(5).default(3), aim: z.number().min(1).max(2.5).default(1.6),
  breakBonus: z.int().min(0).max(30).default(8), lastHit: z.int().min(0).max(40).default(12),
});
type R = z.infer<typeof CibleRules>;
/** Ce que chaque point donne à l'automate tant qu'il tient. */
export const PARTS = ["oeil", "bras-g", "bras-d", "jambes", "ressort"] as const;
export type Part = (typeof PARTS)[number];
export const CIBLES = 4;
type Point = { topic: Topic; hp: number; max: number; broken: boolean };
type Agent = { cover: number; down: boolean; aim: boolean; bounty: number; hits: number; breaks: number };
export type CibleState = { r: R; kind: number; variant: string; base: Difficulty; round: number; rounds: number; hp: number; max: number; points: Point[]; guard: number[]; agents: Agent[] };
export type CibleChoice = { at: number } | { cover: true };
export type CibleView = {
  kind: number; hp: number; max: number; angry: boolean; round: number; rounds: number; open: boolean;
  points: { part: Part; topic: string; subject: string; hp: number; max: number; broken: boolean; guarded: boolean | null; locked: boolean }[];
  agents: { cover: number; down: boolean; aim: boolean; bounty: number; full: boolean }[];
};

const HEART = 4;
/** Un guerrier attend qu'un élève réussisse (`holdBack`) : il pèse moins qu'un élève dans la vie de l'automate. */
const HELP = 0.66;
const brokenCount = (s: CibleState) => s.points.filter((p) => p.broken).length;
const heartOpen = (s: CibleState) => brokenCount(s) >= 2;
const angry = (s: CibleState) => s.hp <= s.max / 2;
const targets = (s: CibleState) => s.points.map((p, i) => i).filter((i) => !s.points[i]!.broken && (i !== HEART || heartOpen(s)));

export const cible: Engine<CibleState, CibleChoice, CibleView, R> = {
  rules: CibleRules, variants: ["classique", "nuit"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    const max = Math.round(sum(o.seats.map((x) => (x.bot ? HELP : 1))) * rounds * o.rules.toughness), topics = drawTopics(o.topics, 5, r), part = Math.max(o.rules.damage, Math.round(max * 0.17));
    const s: CibleState = {
      r: o.rules, kind: o.week % CIBLES, variant: o.variant, base: o.difficulty, round: 1, rounds, hp: max, max,
      points: topics.map((topic) => ({ topic, hp: part, max: part, broken: false })), guard: [],
      agents: o.seats.map(() => ({ cover: o.rules.cover, down: false, aim: false, bounty: 0, hits: 0, breaks: 0 })),
    };
    s.guard = [r.int(0, 3)];
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => !s.agents[i]!.down,
  check(s, i, raw) {
    if (field(raw, "cover") === true) { if (s.agents[i]!.aim && s.agents[i]!.cover >= s.r.cover) throw new RuleError("deja-pret"); return { cover: true }; }
    const at = asIndex(field(raw, "at"), 5);
    if (!targets(s).includes(at)) throw new RuleError(s.points[at]!.broken ? "deja-brise" : "ressort-ferme");
    return { at };
  },
  demand: (s, _i, c) => ("cover" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.points[c.at]!.topic.id, difficulty: levelOf(s.base + (c.at === HEART ? 1 : 0)) }),
  bot(s, i, r) {
    const a = s.agents[i]!, dark = s.variant === "nuit" && !s.points[0]!.broken, free = targets(s).filter((x) => dark || !s.guard.includes(x)), pool = free.length ? free : targets(s);
    if (a.cover === 1 && !a.aim && r.next() < 0.7) return { cover: true };
    // le plus entamé attire les tirs : c'est ce qui fait les tirs groupés
    const low = [...pool].sort((x, y) => s.points[x]!.hp - s.points[y]!.hp)[0]!;
    return { at: r.next() < 0.6 ? low : r.pick(pool) };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], n = s.agents.length;
    s.agents.forEach((a, i) => { if (a.down) { a.down = false; a.cover = 2; ev.push({ k: "retour", s: i }); } });
    const eye = !s.points[0]!.broken, legs = !s.points[3]!.broken, arms = [1, 2].filter((i) => !s.points[i]!.broken).length;
    const shots = moves.filter((m) => m.choice && "at" in m.choice).map((m) => ({ ...m, at: (m.choice as { at: number }).at }));
    for (const m of moves) if (m.choice && "cover" in m.choice) {
      const a = s.agents[m.seat]!;
      if (hit(m)) { a.cover = Math.min(s.r.cover, a.cover + 1); a.aim = true; ev.push({ k: "abri", s: m.seat }); } else ev.push({ k: "abri-rate", s: m.seat });
    }
    for (let at = 0; at < 5; at++) {
      const here = shots.filter((m) => m.at === at), good = here.filter(hit), p = s.points[at]!, guarded = s.guard.includes(at);
      if (!here.length) continue;
      const group = good.length >= 2 ? s.r.group : 1;
      if (good.length >= 2) ev.push({ k: "groupe", t: at, n: good.length });
      for (const m of here) {
        const a = s.agents[m.seat]!;
        if (hit(m)) {
          const d = Math.round(s.r.damage * m.strength * group * (a.aim ? s.r.aim : 1) * (guarded ? 1 - 0.25 * arms : 1) * (at === HEART ? 2 : 1) * (legs ? 1 : 1.15));
          a.aim = false; a.hits++; a.bounty += d;
          s.hp = Math.max(0, s.hp - d); if (at !== HEART) p.hp = Math.max(0, p.hp - d);
          ev.push({ k: "touche", s: m.seat, t: at, n: d });
          if (s.hp === 0 && !ev.some((e) => e.k === "fin")) { a.bounty += s.r.lastHit; ev.push({ k: "fin", s: m.seat }); }
        } else {
          a.aim = false;
          // tant que l'œil tient, un tir raté se voit ; le point gardé riposte toujours
          if (eye || guarded) { a.cover--; ev.push({ k: "riposte", s: m.seat, t: at }); if (a.cover <= 0) { a.down = true; ev.push({ k: "a-terre", s: m.seat }); } } else ev.push({ k: "rate", s: m.seat, t: at });
        }
      }
      if (!p.broken && at !== HEART && p.hp === 0) {
        p.broken = true;
        const best = [...good].sort((a, b) => b.strength - a.strength)[0]!;
        s.agents[best.seat]!.breaks++;
        for (const m of good) s.agents[m.seat]!.bounty += Math.round(s.r.breakBonus / (m.seat === best.seat ? 1 : 2));
        ev.push({ k: "brise", s: best.seat, t: at });
        if (brokenCount(s) === 2) ev.push({ k: "ressort" });
      }
    }
    if (!angry(prev) && angry(s) && s.hp > 0) ev.push({ k: "colere" });
    const done = s.hp === 0 || s.round >= s.rounds;
    if (!done) {
      s.round++;
      const pool = targets(s), wanted = Math.min(angry(s) ? 2 : 1, Math.max(0, pool.length - 1));
      s.guard = r.shuffle(pool).slice(0, wanted);
      ev.push({ k: "garde" });
    }
    return { state: s, events: ev, outcome: done ? end(s, n) : null };
  },
  view(s) {
    const open = heartOpen(s);
    return {
      kind: s.kind, hp: s.hp, max: s.max, angry: angry(s), round: s.round, rounds: s.rounds, open,
      // variante « nuit » : la garde ne se voit qu'une fois l'œil brisé
      points: s.points.map((p, i) => ({ part: PARTS[i]!, topic: p.topic.label, subject: p.topic.subject, hp: p.hp, max: p.max, broken: p.broken, locked: i === HEART && !open, guarded: s.variant === "nuit" && !s.points[0]!.broken ? null : s.guard.includes(i) })),
      agents: s.agents.map((a) => ({ cover: a.cover, down: a.down, aim: a.aim, bounty: a.bounty, full: a.aim && a.cover >= s.r.cover })),
    };
  },
};

function end(s: CibleState, n: number): Outcome {
  const won = s.hp === 0, ranks = ranked(s.agents.map((a) => a.bounty)), quick = s.round <= Math.ceil(s.rounds * 0.75);
  return { won, reason: won ? "cible-neutralisee" : "cible-echappee", results: s.agents.map((a, i) => ({ seat: i, won, rank: ranks[i]!, score: a.bounty, stars: (won ? clamp(1 + Number(quick) + Number(a.bounty >= (sum(s.agents.map((x) => x.bounty)) / n) * 0.9), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
