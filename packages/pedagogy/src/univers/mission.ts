/**
 * La Mission Secrète (exploration). Chacun reçoit un ordre que les autres ignorent, et le remplit
 * sous leurs yeux.
 *
 * L'annexe a neuf salles. À chaque manche on va dans une salle voisine, ou on reste. Bonne
 * réponse : on fouille sans bruit ; les autres savent seulement que la salle a été visitée.
 * Mauvaise réponse : on ne bouge pas, on se fait entendre, et tout le monde sait où l'on est. On voit qui est
 * dans la même salle que soi. Deux conseils, au milieu et à la fin : chacun peut accuser un
 * agent d'une mission. Bien vu, sa mission est grillée ; mal vu, on perd des points.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, type Engine, type Ev, type Outcome, type Topic } from "./moteur";

export const MissionRules = z.object({
  rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(4).max(10).default(6),
  success: z.int().default(30), burned: z.int().default(12), search: z.int().default(3), seen: z.int().default(12), wrong: z.int().default(5),
});
type R = z.infer<typeof MissionRules>;
/** Les salles, par étage, et leurs passages. */
export const ROOMS = ["cour", "atelier", "cantine", "couloir", "bibliotheque", "infirmerie", "labo", "archives", "toit"] as const;
export type Room = (typeof ROOMS)[number];
export const FLOOR = [0, 0, 0, 1, 1, 1, 2, 2, 2] as const;
export const DOORS: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [2, 5], [3, 6], [4, 7], [5, 8], [1, 4]];
export const nextTo = (a: number): number[] => DOORS.flatMap(([x, y]) => (x === a ? [y] : y === a ? [x] : [])).sort((x, y) => x - y);
export function steps(a: number, b: number): number {
  let edge = [a], d = 0; const seen = new Set(edge);
  while (!seen.has(b)) { edge = edge.flatMap(nextTo).filter((x) => !seen.has(x) && seen.add(x)); d++; }
  return d;
}
export const MISSIONS = ["fouille", "ronde", "ombre", "solitaire", "coursier"] as const;
export type MissionKind = (typeof MISSIONS)[number];
/** `rooms` : salles visées ; `on` : agent à suivre ; `need` : nombre de fois. */
export type Mission = { kind: MissionKind; rooms: number[]; on: number | null; need: number; done: number; marks: number[]; burned: boolean };
type Agent = { at: number; missions: Mission[]; points: number; right: number; seen: { round: number; who: number; at: number }[]; caught: number };
export type MissionState = { r: R; variant: string; base: Difficulty; /** Tour de marche. */ round: number; rounds: number; council: boolean; topics: Topic[]; agents: Agent[]; traces: { round: number; rooms: number[] }[]; noises: { round: number; who: number; at: number }[] };
export type MissionChoice = { to: number } | { accuse: number; of: MissionKind } | { pass: true };
export type MissionView = {
  round: number; rounds: number; council: boolean; last: boolean; rooms: { topic: string; subject: string }[]; at: number | null; exits: number[];
  missions: { kind: MissionKind; rooms: number[]; on: number | null; need: number; done: number; marks: number[]; burned: boolean }[];
  /** Ce que ce siège sait des autres : même salle, ou bruit entendu par tous. */
  seen: { round: number; who: number; at: number; loud: boolean }[]; here: number[]; traces: { round: number; rooms: number[] }[];
  agents: { points: number; burned: boolean }[];
};
const complete = (m: Mission) => m.done >= m.need;
const councilAfter = (s: MissionState, round: number) => round === Math.floor(s.rounds / 2) || round === s.rounds;

function draw(r: Rng, i: number, n: number, not: MissionKind[]): Mission {
  const kinds = MISSIONS.filter((k) => !not.includes(k) && (k !== "ombre" || n > 2)), kind = r.pick(kinds), rooms = r.shuffle([...ROOMS.keys()]);
  const base = { kind, on: null, done: 0, marks: [] as number[], burned: false };
  if (kind === "fouille") return { ...base, rooms: spread(rooms, 3), need: 3 };
  if (kind === "ronde") return { ...base, rooms: [], need: 3 };
  if (kind === "ombre") return { ...base, rooms: [], on: r.pick(Array.from({ length: n }, (_, j) => j).filter((j) => j !== i)), need: 2 };
  if (kind === "solitaire") return { ...base, rooms: [], need: 3 };
  const from = rooms[0]!, to = rooms.find((x) => { const d = steps(from, x); return d >= 2 && d <= 3; })!;
  return { ...base, rooms: [from, to], need: 2 };
}
/** Trois salles assez proches pour tenir dans la partie. */
function spread(rooms: number[], n: number): number[] {
  const out = [rooms[0]!];
  for (const x of rooms.slice(1)) if (out.length < n && steps(out.at(-1)!, x) <= 2) out.push(x);
  return out;
}

export const mission: Engine<MissionState, MissionChoice, MissionView, R> = {
  rules: MissionRules, variants: ["classique", "double"], seats: { min: 1, max: 16, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, starts = r.shuffle([...ROOMS.keys()]);
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, council: false, topics: drawTopics(o.topics, ROOMS.length, r), traces: [], noises: [],
      agents: o.seats.map((_, i) => { const a = draw(r, i, n, []); return { at: starts[i % starts.length]!, missions: o.variant === "double" ? [a, draw(r, i, n, [a.kind])] : [a], points: 0, right: 0, seen: [], caught: 0 }; }),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  // chacun a son ordre : personne n'avance pour un autre
  camp: () => null,
  check(s, i, raw) {
    if (s.council) {
      if (field(raw, "pass") === true) return { pass: true };
      const on = asIndex(field(raw, "accuse"), s.agents.length), of = MISSIONS.find((k) => k === field(raw, "of"));
      if (!of) throw new RuleError("invalide");
      if (on === i) throw new RuleError("soi-meme");
      return { accuse: on, of };
    }
    const to = asIndex(field(raw, "to"), ROOMS.length), at = s.agents[i]!.at;
    if (to !== at && !nextTo(at).includes(to)) throw new RuleError("trop-loin");
    return { to };
  },
  demand: (s, _i, c) => ("to" in c ? { topic: s.topics[c.to]!.id, difficulty: s.base } : null),
  bot(s, i, r) {
    const me = s.agents[i]!;
    if (s.council) {
      // accuse seulement quelqu'un qu'il a vu plusieurs fois, et pas toujours juste
      const known = [...new Set(me.seen.map((x) => x.who))];
      if (!known.length || r.next() < 0.55) return { pass: true };
      const on = r.pick(known);
      return { accuse: on, of: r.next() < 0.3 ? s.agents[on]!.missions[0]!.kind : r.pick(MISSIONS) };
    }
    const m = me.missions.find((x) => !complete(x)), ways = [me.at, ...nextTo(me.at)];
    if (!m) return { to: r.pick(ways) };
    const goal = m.kind === "fouille" ? m.rooms.find((x) => !m.marks.includes(x)) : m.kind === "coursier" ? m.rooms[m.done] : m.kind === "ombre" ? s.agents[m.on!]!.at : m.kind === "ronde" ? ways.find((w) => !m.marks.includes(FLOOR[w]!)) : ways.find((w) => !s.agents.some((a, j) => j !== i && a.at === w));
    if (goal === undefined) return { to: r.pick(ways) };
    return { to: [...ways].sort((a, b) => steps(a, goal) - steps(b, goal))[0]! };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.council) {
      const burn: number[] = [];
      for (const m of moves) {
        const a = s.agents[m.seat]!, c = m.choice;
        if (!c || !("accuse" in c)) continue;
        const found = s.agents[c.accuse]!.missions.findIndex((x) => x.kind === c.of && !x.burned);
        if (found >= 0) { a.points += s.r.seen; a.caught++; burn.push(c.accuse * 10 + found); ev.push({ k: "perce-a-jour", s: m.seat, o: c.accuse, x: c.of }); }
        else { a.points = Math.max(0, a.points - s.r.wrong); ev.push({ k: "fausse-piste", s: m.seat, o: c.accuse }); }
      }
      for (const b of new Set(burn)) { const who = Math.floor(b / 10); s.agents[who]!.missions[b % 10]!.burned = true; }
      s.council = false;
      if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
      s.round++;
      return { state: s, events: ev, outcome: null };
    }
    const good = new Set<number>(), trail = new Set<number>();
    for (const m of moves) {
      const a = s.agents[m.seat]!;
      if (!m.choice || !("to" in m.choice)) continue;
      // une réponse ratée ne fait pas un pas : on reste où l'on est, et on se fait entendre
      if (hit(m)) { a.at = m.choice.to; good.add(m.seat); trail.add(a.at); a.right++; a.points += Math.round(s.r.search * m.strength); }
      else { s.noises.push({ round: s.round, who: m.seat, at: a.at }); ev.push({ k: "bruit", s: m.seat, t: a.at }); }
    }
    s.traces.push({ round: s.round, rooms: [...trail].sort((x, y) => x - y) });
    for (const x of trail) ev.push({ k: "trace", t: x });
    s.agents.forEach((a, i) => {
      const here = s.agents.map((_, j) => j).filter((j) => j !== i && s.agents[j]!.at === a.at);
      for (const who of here) a.seen.push({ round: s.round, who, at: a.at });
      if (here.length) ev.push({ k: "croise", s: i, t: a.at, n: here.length, to: [i] });
      if (!good.has(i)) return;
      for (const m of a.missions) {
        if (complete(m)) continue;
        const was = m.done;
        if (m.kind === "fouille" && m.rooms.includes(a.at) && !m.marks.includes(a.at)) { m.marks.push(a.at); m.done++; }
        if (m.kind === "ronde" && !m.marks.includes(FLOOR[a.at]!)) { m.marks.push(FLOOR[a.at]!); m.done++; }
        if (m.kind === "ombre" && here.includes(m.on!)) m.done++;
        if (m.kind === "solitaire" && !here.length) m.done++;
        if (m.kind === "coursier" && a.at === m.rooms[m.done]) { m.marks.push(a.at); m.done++; }
        if (m.done > was) ev.push({ k: complete(m) ? "mission-faite" : "mission-avance", s: i, n: m.done, to: [i] });
      }
    });
    if (councilAfter(s, s.round) && s.agents.length > 1) { s.council = true; ev.push({ k: "conseil" }); return { state: s, events: ev, outcome: null }; }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.agents[seat]!;
    const loud = s.noises.filter((x) => x.who !== seat).map((x) => ({ ...x, loud: true })), close = (me?.seen ?? []).map((x) => ({ ...x, loud: false }));
    return {
      round: s.round, rounds: s.rounds, council: s.council, last: s.round >= s.rounds, rooms: s.topics.map((t) => ({ topic: t.label, subject: t.subject })), at: me?.at ?? null, exits: me ? nextTo(me.at) : [],
      missions: (me?.missions ?? []).map((m) => ({ ...m, rooms: [...m.rooms], marks: [...m.marks] })),
      seen: [...loud, ...close.filter((c) => !loud.some((l) => l.round === c.round && l.who === c.who))].sort((a, b) => a.round - b.round || a.who - b.who),
      here: me ? s.agents.map((_, j) => j).filter((j) => j !== seat && s.agents[j]!.at === me.at && s.round > 1) : [], traces: clone(s.traces),
      agents: s.agents.map((a) => ({ points: a.points, burned: a.missions.some((m) => m.burned) })),
    };
  },
};

function end(s: MissionState): Outcome {
  const pts = s.agents.map((a) => a.points + a.missions.reduce((n, m) => n + (complete(m) ? (m.burned ? s.r.burned : s.r.success) : 0), 0)), ranks = ranked(pts);
  const results = s.agents.map((a, i) => { const all = a.missions.every(complete), clean = a.missions.every((m) => !m.burned); return { seat: i, won: all && clean, rank: ranks[i]!, score: pts[i]!, stars: (all && clean ? clamp(1 + Number(a.caught > 0) + Number(ranks[i] === 1), 1, 3) : all ? 1 : 0) as 0 | 1 | 2 | 3 }; });
  return { won: results.some((x) => x.won), reason: "rapport", results };
}
