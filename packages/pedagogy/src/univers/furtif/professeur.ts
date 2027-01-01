/**
 * Protection du Professeur (combat, coopératif). M. Tilleul recopie la leçon que les machines
 * veulent effacer. Il a besoin de quelques manches, dos à la salle.
 *
 * Quatre entrées, une matière chacune. Les machines avancent d'un pas ou deux par manche, à
 * découvert, et l'arrivée suivante est annoncée. On vise une entrée : le tir touche la plus
 * proche, et deux tirs justes au même endroit portent plus. On pousse une barricade, question
 * plus dure : elle arrête deux pas. On sert le thé : le professeur reprend un cœur. On se tient prêt : le tir
 * suivant porte plus. Une machine qui arrive jusqu'à lui en retire. Une erreur ne fait rien : ce sont les machines qui avancent.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { done as doneOf, starsOf } from "./equipe";

export const ProfesseurRules = z.object({
  rounds: z.int().min(4).max(14).default(9), shortRounds: z.int().min(4).max(10).default(6), hearts: z.int().min(2).max(9).default(5), tea: z.int().min(0).max(5).default(2),
  /** Solidité des machines qui entrent à chaque manche, par agent. Plus haut : plus dur. */
  threat: z.number().min(0.2).max(1.2).default(0.66), group: z.number().min(1).max(2).default(1.25), hold: z.int().min(1).max(4).default(2), aim: z.number().min(1).max(2.5).default(1.6),
  shot: z.int().default(10), wall: z.int().default(10), care: z.int().default(8),
});
type R = z.infer<typeof ProfesseurRules>;
export const LANES = ["porte", "fenetre", "trappe", "conduit"] as const;
export type Lane = (typeof LANES)[number];
/** Machines : puce rapide, cancrelat, enclume lourde. `hp` : solidité pour une équipe de quatre. */
export const MACHINES = [{ kind: "puce", hp: 1, speed: 2, bite: 1 }, { kind: "cancrelat", hp: 2, speed: 1, bite: 1 }, { kind: "enclume", hp: 4, speed: 1, bite: 2 }] as const;
type Foe = { id: number; kind: number; lane: number; hp: number; max: number; /** Pas restants jusqu'au professeur. */ far: number };
type Agent = { points: number; downs: number; aim: boolean };
export type ProfesseurState = {
  r: R; variant: string; base: Difficulty; round: number; rounds: number; hearts: number; tea: number; topics: Topic[]; bars: number[]; foes: Foe[]; coming: Foe[]; next: number; debt: number; agents: Agent[];
};
export type ProfesseurChoice = { at: number } | { bar: number } | { tea: true } | { aim: true } | { /** Plus rien à préparer : on regarde. */ rest: true };
export type ProfesseurView = {
  round: number; rounds: number; hearts: number; max: number; tea: number; lanes: { topic: string; subject: string; bar: number }[];
  foes: { id: number; kind: number; lane: number; hp: number; max: number; far: number }[];
  /** Arrivées de la manche suivante ; entrée nulle quand la variante la cache. */ coming: { kind: number; lane: number | null }[]; agents: Agent[];
};
export const FAR = 3;
/** La matière d'une entrée change toutes les deux manches. */
const topicOf = (s: ProfesseurState, lane: number) => s.topics[(lane + 4 * Math.floor((s.round - 1) / 2)) % s.topics.length]!;
const scale = (s: { agents: unknown[] }) => Math.max(1, s.agents.length / 4);
const front = (s: ProfesseurState, lane: number) => s.foes.filter((f) => f.lane === lane).sort((a, b) => a.far / MACHINES[a.kind]!.speed - b.far / MACHINES[b.kind]!.speed || a.id - b.id);

/** Les machines d'une manche, tirées dans un budget qui grandit avec le temps et le nombre d'agents. */
function wave(s: ProfesseurState, round: number, r: Rng): Foe[] {
  if (round >= s.rounds) return [];
  s.debt += s.r.threat * 4 * (0.75 + (0.5 * round) / s.rounds);
  const out: Foe[] = [], k = scale(s), lanes = r.shuffle([0, 1, 2, 3]);
  while (out.length < 4) {
    const can = MACHINES.map((_, i) => i).filter((i) => MACHINES[i]!.hp <= s.debt + 0.35 && (i < 2 || round >= 3) && (i > 0 || round >= 2));
    if (!can.length) break;
    const kind = r.pick(can), hp = Math.round(MACHINES[kind]!.hp * k * 10) / 10; s.debt -= MACHINES[kind]!.hp;
    out.push({ id: s.next++, kind, lane: lanes[out.length % 3]!, hp, max: hp, far: FAR });
  }
  return out;
}

export const professeur: Engine<ProfesseurState, ProfesseurChoice, ProfesseurView, R> = {
  rules: ProfesseurRules, variants: ["annonce", "obscur"], seats: { min: 1, max: 12, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    const s: ProfesseurState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, hearts: o.rules.hearts, tea: o.rules.tea, topics: drawTopics(o.topics, 8, r), bars: [0, 0, 0, 0], foes: [], coming: [], next: 1, debt: 0.6, agents: o.seats.map(() => ({ points: 0, downs: 0, aim: false })) };
    s.foes = wave(s, 1, r); s.coming = wave(s, 2, r);
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (field(raw, "rest") === true) { if (s.foes.length || !s.agents[i]!.aim || s.bars.some((b) => !b)) throw new RuleError("invalide"); return { rest: true }; }
    if (field(raw, "aim") === true) { if (s.agents[i]!.aim) throw new RuleError("deja-pret"); return { aim: true }; }
    if (field(raw, "tea") === true) { if (s.tea <= 0) throw new RuleError("plus-de-the"); if (s.hearts >= s.r.hearts) throw new RuleError("en-forme"); return { tea: true }; }
    if (field(raw, "bar") !== undefined) { const bar = asIndex(field(raw, "bar"), 4); if (s.bars[bar]! > 0) throw new RuleError("deja-barre"); return { bar }; }
    const at = asIndex(field(raw, "at"), 4);
    if (!front(s, at).length) throw new RuleError("entree-vide");
    return { at };
  },
  demand: (s, _i, c) => ("rest" in c ? null : "tea" in c || "aim" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : "bar" in c ? { topic: topicOf(s, c.bar).id, difficulty: levelOf(s.base + 1) } : { topic: topicOf(s, c.at).id, difficulty: s.base }),
  bot(s, i, r) {
    if (s.tea > 0 && s.hearts <= s.r.hearts - 2 && i % 4 === s.round % 4) return { tea: true };
    const lanes = [0, 1, 2, 3].filter((l) => front(s, l).length);
    if (!lanes.length) { const free = [0, 1, 2, 3].filter((l) => !s.bars[l]); return !s.agents[i]!.aim ? { aim: true } : free.length ? { bar: r.pick(free) } : s.tea > 0 && s.hearts < s.r.hearts ? { tea: true } : { rest: true }; }
    // d'abord ce qui arrive ; ensuite chacun son entrée
    const urgent = [...lanes].sort((a, b) => { const x = front(s, a)[0]!, y = front(s, b)[0]!; return x.far / MACHINES[x.kind]!.speed - y.far / MACHINES[y.kind]!.speed; });
    if (!s.bars[urgent[0]!] && r.next() < 0.12) return { bar: urgent[0]! };
    return { at: r.next() < 0.6 ? urgent[(i + s.round) % Math.min(2, urgent.length)]! : r.pick(lanes) };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], done = doneOf(moves);
    for (const m of moves) if (m.choice && !hit(m)) ev.push({ k: "rate", s: m.seat });
    for (const m of done) if ("bar" in m.choice) { const l = m.choice.bar, a = s.agents[m.seat]!; a.points += s.r.wall; if (!s.bars[l]) s.bars[l] = s.r.hold; else s.bars[l]!++; ev.push({ k: "barre", s: m.seat, t: l }); }
    for (const m of done) if ("tea" in m.choice) { if (s.tea > 0 && s.hearts < s.r.hearts) { s.tea--; s.hearts++; s.agents[m.seat]!.points += s.r.care; ev.push({ k: "the", s: m.seat, n: s.hearts }); } }
    for (const m of done) if ("aim" in m.choice) { s.agents[m.seat]!.aim = true; s.agents[m.seat]!.points += 3; ev.push({ k: "pret", s: m.seat }); }
    for (let l = 0; l < 4; l++) {
      const shots = done.filter((m) => "at" in m.choice && m.choice.at === l), force = shots.length >= 2 ? s.r.group : 1;
      if (shots.length >= 2) ev.push({ k: "salve", t: l, n: shots.length });
      for (const m of shots) {
        // un tir trop fort continue sur la machine suivante
        const a = s.agents[m.seat]!; let power = m.strength * force * (a.aim ? s.r.aim : 1); a.aim = false; a.points += Math.round(s.r.shot * m.strength);
        for (const f of front(s, l)) { if (power <= 0.01) break; const d = Math.min(f.hp, power); f.hp = Math.round((f.hp - d) * 100) / 100; power -= d; ev.push({ k: "tir", s: m.seat, t: l, o: f.id }); if (f.hp <= 0.05) { a.downs++; a.points += 4; s.foes = s.foes.filter((x) => x.id !== f.id); ev.push({ k: "casse", s: m.seat, t: l, o: f.id }); } }
      }
    }
    // les machines avancent : la première de chaque entrée bute sur la barricade
    for (let l = 0; l < 4; l++) {
      const line = front(s, l); let stop = s.bars[l]! > 0;
      if (stop && line.length) { s.bars[l]!--; ev.push({ k: "bute", t: l, o: line[0]!.id, n: s.bars[l]! }); }
      for (const f of line) { if (stop) { stop = false; continue; } f.far -= MACHINES[f.kind]!.speed; if (f.far <= 0) { const bite = MACHINES[f.kind]!.bite; s.hearts = Math.max(0, s.hearts - bite); s.foes = s.foes.filter((x) => x.id !== f.id); ev.push({ k: "mord", t: l, o: f.id, n: bite }); } }
    }
    if (s.hearts === 0) return { state: s, events: [...ev, { k: "efface" }], outcome: end(s, false) };
    if (s.round >= s.rounds) return { state: s, events: [...ev, { k: "copie" }], outcome: end(s, true) };
    s.round++; s.foes.push(...s.coming); if (s.coming.length) ev.push({ k: "vague", n: s.coming.length }); s.coming = wave(s, s.round + 1, r);
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    return {
      round: s.round, rounds: s.rounds, hearts: s.hearts, max: s.r.hearts, tea: s.tea, lanes: LANES.map((_, l) => { const t = topicOf(s, l); return { topic: t.label, subject: t.subject, bar: s.bars[l]! }; }),
      foes: s.foes.map((f) => ({ ...f })), coming: s.coming.map((f) => ({ kind: f.kind, lane: s.variant === "obscur" ? null : f.lane })), agents: s.agents.map((a) => ({ ...a })),
    };
  },
};
function end(s: ProfesseurState, won: boolean): Outcome {
  const ranks = ranked(s.agents.map((a) => a.points)), mean = sum(s.agents.map((a) => a.points)) / s.agents.length;
  return { won, reason: won ? "lecon-sauvee" : "lecon-effacee", results: s.agents.map((a, i) => ({ seat: i, won, rank: ranks[i]!, score: a.points, stars: starsOf(won, s.hearts >= Math.ceil(s.r.hearts * 0.6), a.points >= mean * 0.9) })) };
}
