/**
 * La Traque (exploration, coopératif). Un automate court dans le quartier, et personne ne le voit.
 *
 * À chaque manche il change de rue. On piste une rue voisine : une bonne réponse y mène et montre
 * la trace qu'il y a laissée, son âge et sa direction. On tend l'oreille : on apprend à combien de
 * rues il se trouve. On tend un filet, question plus dure, dans la rue où il est ou dans celle
 * où il va. Pris au filet, il perd une roue et s'arrache ; à la dernière, il ne court plus. Le plan
 * montre toujours la zone où il peut être, d'après ce que l'équipe sait. Une erreur laisse sur place.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { done as doneOf, starsOf } from "./equipe";

export const TraqueRules = z.object({
  rounds: z.int().min(6).max(20).default(14), shortRounds: z.int().min(5).max(14).default(11),
  wheels: z.int().min(1).max(5).default(2), shortWheels: z.int().min(1).max(4).default(2),
  /** Manches pendant lesquelles une trace reste lisible, dans la variante « brume ». */
  fog: z.int().min(1).max(5).default(2),
  trace: z.int().default(5), seen: z.int().default(12), net: z.int().default(30), listen: z.int().default(4),
});
type R = z.infer<typeof TraqueRules>;
/** Le quartier : place de chaque rue sur le plan (sur 100 × 100), puis les passages. */
export const PLACES = ["annexe", "marche", "gare", "pont", "kiosque", "stade", "cinema", "quai", "jardin", "garage", "citerne", "boulangerie", "poste"] as const;
export type Place = (typeof PLACES)[number];
export const PLACE_AT: readonly (readonly [number, number])[] = [[50, 52], [30, 18], [9, 33], [10, 76], [31, 58], [50, 13], [70, 22], [30, 90], [52, 88], [90, 39], [91, 9], [71, 61], [89, 80]];
export const STREETS: readonly (readonly [number, number])[] = [[0, 4], [0, 5], [0, 8], [0, 11], [1, 2], [1, 4], [1, 5], [2, 3], [2, 4], [3, 4], [3, 7], [4, 7], [5, 6], [6, 9], [6, 10], [6, 11], [7, 8], [8, 11], [8, 12], [9, 10], [9, 11], [9, 12], [11, 12]];
export const streetsOf = (a: number): number[] => STREETS.flatMap(([x, y]) => (x === a ? [y] : y === a ? [x] : [])).sort((x, y) => x - y);
export function blocks(a: number, b: number): number {
  let edge = [a], d = 0; const seen = new Set(edge);
  while (!seen.has(b)) { edge = edge.flatMap(streetsOf).filter((x) => !seen.has(x) && seen.add(x)); d++; }
  return d;
}
type Known = { at: number; /** Manche au début de laquelle il s'y trouvait. */ round: number };
type Trace = { at: number; /** Rue prise en partant. */ to: number; /** Manche au début de laquelle il s'y trouvait. */ since: number };
type Agent = { at: number; points: number; right: number };
export type TraqueState = {
  r: R; kind: number; variant: string; base: Difficulty; round: number; rounds: number; wheels: number; need: number; topics: Topic[]; topicOf: number[];
  /** Où il était au début de chaque manche, et pendant les trois d'avant ; la dernière case est sa place actuelle. Reste sur le serveur. */
  path: number[]; agents: Agent[]; traces: Trace[]; heard: { from: number; d: number; round: number }[]; /** Rues vues vides, et quand. */ empty: Known[]; known: Known | null; over: boolean;
};
export type TraqueChoice = { go: number } | { net: number } | { listen: true };
export type TraqueView = {
  kind: number; round: number; rounds: number; wheels: number; need: number; at: number | null; near: number[]; places: { topic: string; subject: string }[];
  agents: { at: number; points: number }[]; traces: { at: number; to: number; age: number }[]; heard: { from: number; d: number; round: number }[];
  known: Known | null; /** Rues où il peut se trouver, d'après ce que l'équipe a appris. */ zone: number[]; /** Le chemin entier, une fois la partie finie. */ path: number[] | null;
};
const PRE = 3, ALL = PLACES.map((_, i) => i);
const here = (s: TraqueState) => s.path.at(-1)!;
/** Manche au début de laquelle il était à la case `k` du chemin. */
const when = (k: number) => k + 1 - PRE;
/** Tout ce que l'équipe peut déduire : on part de la dernière certitude et on déroule les manches. */
export function zoneOf(s: Pick<TraqueState, "round" | "known" | "heard" | "empty">): number[] {
  const first = s.known?.round ?? Math.min(s.round, ...s.heard.map((x) => x.round), ...s.empty.map((x) => x.round));
  let set = new Set(s.known ? [s.known.at] : ALL);
  for (let k = first; k <= s.round; k++) {
    if (k > first) set = new Set([...set].flatMap(streetsOf));
    const next = [...set].filter((x) => s.heard.every((h) => h.round !== k || blocks(h.from, x) === h.d) && s.empty.every((e) => e.round !== k || e.at !== x));
    set = new Set(next.length ? next : set);
  }
  return [...set].sort((a, b) => a - b);
}

/** Une rue où il a de la place : il évite les agents, et revient rarement sur ses pas. */
function flee(s: TraqueState, r: Rng): number {
  const now = here(s), last = s.path.at(-2), busy = new Set(s.agents.map((a) => a.at)), ways = streetsOf(now), w = ways.map((x) => (busy.has(x) ? 0.12 : 1) * (x === last ? 0.25 : 1));
  let x = r.next() * sum(w); for (let i = 0; i < ways.length; i++) { x -= w[i]!; if (x <= 0) return ways[i]!; }
  return ways.at(-1)!;
}

export const traque: Engine<TraqueState, TraqueChoice, TraqueView, R> = {
  rules: TraqueRules, variants: ["quartier", "brume"], seats: { min: 1, max: 8, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), topics = drawTopics(o.topics, 6, r), far = ALL.filter((i) => blocks(0, i) >= 2), order = r.shuffle(ALL);
    const path = [r.pick(far)]; while (path.length <= PRE) path.push(r.pick(streetsOf(path.at(-1)!).filter((x) => x !== 0 && x !== path.at(-2))));
    return {
      r: o.rules, kind: o.week % 4, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, wheels: 0, need: o.short ? o.rules.shortWheels : o.rules.wheels,
      topics, topicOf: PLACES.map((_, i) => order.indexOf(i) % topics.length), path, agents: o.seats.map(() => ({ at: 0, points: 0, right: 0 })), traces: [], heard: [], empty: [], known: null, over: false,
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (field(raw, "listen") === true) return { listen: true };
    const net = field(raw, "net") !== undefined, to = asIndex(field(raw, net ? "net" : "go"), PLACES.length), a = s.agents[i]!.at;
    if (to !== a && !streetsOf(a).includes(to)) throw new RuleError("trop-loin");
    return net ? { net: to } : { go: to };
  },
  demand(s, _i, c) {
    if ("listen" in c) return { topic: null, difficulty: levelOf(s.base - 1) };
    return "net" in c ? { topic: s.topics[s.topicOf[c.net]!]!.id, difficulty: levelOf(s.base + 1) } : { topic: s.topics[s.topicOf[c.go]!]!.id, difficulty: s.base };
  },
  bot(s, i, r) {
    const a = s.agents[i]!.at, ways = [a, ...streetsOf(a)], zone = zoneOf(s), near = zone.filter((x) => ways.includes(x));
    if (zone.length > 4 && (i + s.round) % 3 === 0) return { listen: true };
    if (zone.length <= 4 && near.length && r.next() < 0.75) return { net: near[(i + s.round) % near.length]! };
    if (near.length && r.next() < 0.7) return { go: r.pick(near) };
    const aim = r.pick(zone); return { go: [...streetsOf(a)].sort((x, y) => blocks(x, aim) - blocks(y, aim))[0]! };
  },
  shares: () => true,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], now = here(s), done = doneOf(moves);
    for (const m of moves) if (m.choice && !hit(m)) ev.push({ k: "rate", s: m.seat });
    const next = flee(s, r); let seen = false, caught = false;
    for (const m of done) if ("listen" in m.choice) { const a = s.agents[m.seat]!, d = blocks(a.at, now); a.right++; a.points += s.r.listen; s.heard.push({ from: a.at, d, round: s.round }); ev.push({ k: "ecoute", s: m.seat, t: a.at, n: d }); }
    for (const m of done) if ("go" in m.choice) {
      const a = s.agents[m.seat]!, at = m.choice.go; a.at = at; a.right++; ev.push({ k: "marche", s: m.seat, t: at });
      if (at === now) { seen = true; a.points += s.r.seen; ev.push({ k: "vu", s: m.seat, t: at }); continue; }
      s.empty.push({ at, round: s.round }); const last = s.path.lastIndexOf(at), age = s.round - when(last);
      if (last < 0 || (s.variant === "brume" && age > s.r.fog)) { ev.push({ k: "froid", s: m.seat, t: at }); continue; }
      a.points += s.r.trace; s.traces = s.traces.filter((x) => x.at !== at); s.traces.push({ at, to: s.path[last + 1]!, since: when(last) });
      ev.push({ k: "trace", s: m.seat, t: at, o: s.path[last + 1]!, n: age });
      if (!s.known || when(last + 1) > s.known.round) s.known = { at: s.path[last + 1]!, round: when(last + 1) };
    }
    // les filets tombent tous ensemble : plusieurs au bon endroit partagent la prise
    const nets = done.filter((m) => "net" in m.choice), good = nets.filter((m) => [now, next].includes((m.choice as { net: number }).net));
    for (const m of nets) { const a = s.agents[m.seat]!, at = (m.choice as { net: number }).net; a.at = at; a.right++; if (at !== now && at !== next) { s.empty.push({ at, round: s.round }, { at, round: s.round + 1 }); ev.push({ k: "filet-vide", s: m.seat, t: at }); } }
    if (good.length) {
      caught = true; s.wheels++;
      good.forEach((m) => { s.agents[m.seat]!.points += Math.round(s.r.net / Math.sqrt(good.length)); ev.push({ k: "filet", s: m.seat, t: (m.choice as { net: number }).net }); });
    }
    if (s.wheels >= s.need) { s.over = true; ev.push({ k: "pris" }); return { state: s, events: ev, outcome: end(s, true) }; }
    if (caught) {
      // il s'arrache au filet et saute loin de tout le monde ; on voit où il retombe
      const free = ALL.filter((i) => s.agents.every((a) => blocks(a.at, i) >= 2)), to = r.pick(free.length ? free : ALL.filter((i) => blocks(now, i) >= 3));
      s.path.push(to); s.traces = []; s.known = { at: to, round: s.round + 1 }; s.heard = []; s.empty = []; ev.push({ k: "bond", t: now, o: to, n: s.need - s.wheels });
    } else { s.path.push(next); if (seen) { s.known = { at: next, round: s.round + 1 }; ev.push({ k: "fuite", t: now, o: next }); } }
    s.heard = s.heard.filter((x) => s.round - x.round < 3); s.empty = s.empty.filter((x) => s.round - x.round < 3);
    if (s.round >= s.rounds) { s.over = true; ev.push({ k: "matin" }); return { state: s, events: ev, outcome: end(s, false) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const at = seat === null ? null : s.agents[seat]!.at;
    return {
      kind: s.kind, round: s.round, rounds: s.rounds, wheels: s.wheels, need: s.need, at, near: at === null ? [] : [at, ...streetsOf(at)], places: s.topicOf.map((k) => ({ topic: s.topics[k]!.label, subject: s.topics[k]!.subject })),
      agents: s.agents.map((a) => ({ at: a.at, points: a.points })), traces: s.traces.map(({ at, to, since }) => ({ at, to, age: s.round - since })), heard: s.heard.map((x) => ({ ...x })), known: s.known ? { ...s.known } : null, zone: zoneOf(s), path: s.over ? [...s.path] : null,
    };
  },
};
function end(s: TraqueState, won: boolean): Outcome {
  const ranks = ranked(s.agents.map((a) => a.points)), mean = sum(s.agents.map((a) => a.points)) / s.agents.length, quick = s.round <= Math.ceil(s.rounds * 0.75);
  return { won, reason: won ? "traque-prise" : "traque-matin", results: s.agents.map((a, i) => ({ seat: i, won, rank: ranks[i]!, score: a.points, stars: starsOf(won, quick, a.points >= mean * 0.9) })) };
}
