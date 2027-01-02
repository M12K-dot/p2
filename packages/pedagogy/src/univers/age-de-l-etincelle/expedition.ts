/**
 * La Grande Expédition (exploration). Préparer, partir, découvrir une région.
 *
 * D'abord le sac : quelques places à partager entre vivres, cordes, lampes et remèdes. Puis la
 * route, étape par étape, vers une région que personne n'a vue. Chaque manche mange un vivre.
 * Une bonne réponse fait passer ; une mauvaise fait perdre la journée. Une gorge veut une corde,
 * une grotte une lampe, un marais un remède : avec le bon objet on trouve deux fois plus, sans
 * lui il faut un vivre de plus. Le premier à voir un lieu lui donne son nom et marque tous ses points.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, count, flag, place, type Place } from "./commun";

export const ExpeditionRules = z.object({
  steps: z.int().min(4).max(9).default(6), shortSteps: z.int().min(3).max(7).default(4), slack: z.int().min(1).max(8).default(5),
  bag: z.int().min(6).max(20).default(10), forage: z.int().min(1).max(5).default(2), arrival: z.int().min(0).max(60).default(20), spare: z.int().min(0).max(5).default(1),
});
type R = z.infer<typeof ExpeditionRules>;
export const LIEUX = ["plaine", "foret", "gorge", "grotte", "marais", "region"] as const;
export type Lieu = (typeof LIEUX)[number];
/** Ce que l'on met dans le sac. L'objet i + 1 sert dans le lieu i + 2. */
export const SAC = ["vivres", "cordes", "lampes", "remedes"] as const;
const TOOL: Record<number, number> = { 2: 1, 3: 2, 4: 3 };
type Node = { kind: number; topic: Topic; worth: number; first: number | null; seen: boolean };
type Walker = { at: number; row: number; bag: number[]; path: number[]; points: number; found: number; right: number; state: "route" | "arrive" | "rentre" };
export type ExpeditionState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; steps: number; /** Colonnes d'étapes, trois lieux chacune ; la dernière est la région. */ map: Node[][]; walkers: Walker[] };
export type ExpeditionChoice = { sac: number[] } | { vers: number } | { cueillir: true };
export type ExpeditionView = {
  round: number; rounds: number; steps: number; packing: boolean; bagMax: number; forage: number;
  map: (Place & { kind: number | null; worth: number | null; first: number | null })[][]; walkers: { at: number; row: number; points: number; found: number; state: Walker["state"]; path: number[] }[];
  mine: { bag: number[]; exits: number[] } | null;
};
const exits = (s: ExpeditionState, w: Walker): number[] => { const next = s.map[w.at + 1]; return !next ? [] : next.length === 1 ? [0] : w.at < 0 ? [0, 1, 2] : [0, 1, 2].filter((x) => Math.abs(x - w.row) <= 1); };

export const expedition: Engine<ExpeditionState, ExpeditionChoice, ExpeditionView, R> = {
  rules: ExpeditionRules, variants: ["classique", "brume"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), steps = o.short ? o.rules.shortSteps : o.rules.steps, topics = drawTopics(o.topics, steps * 3 + 1, r);
    const map: Node[][] = Array.from({ length: steps }, (_, c) => { const kinds = r.shuffle([0, 1, 2, 3, 4]).slice(0, 3); return kinds.map((kind, i) => ({ kind, topic: topics[c * 3 + i]!, worth: 4 + (kind >= 2 ? 3 : 0) + r.int(0, 2), first: null, seen: false })); });
    map.push([{ kind: 5, topic: topics[steps * 3]!, worth: 10, first: null, seen: true }]);
    // une route plus longue donne un sac plus grand
    return { r: { ...o.rules, bag: o.rules.bag + 2 * Math.max(0, steps - 4) }, variant: o.variant, base: o.difficulty, round: 1, rounds: 1 + steps + o.rules.slack + Math.max(0, steps - 4), steps, map, walkers: o.seats.map(() => ({ at: -1, row: 1, bag: [0, 0, 0, 0], path: [], points: 0, found: 0, right: 0, state: "route" })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.walkers[i]!.state === "route",
  check(s, i, raw) {
    if (s.round === 1) {
      const bag = field(raw, "sac"); if (!Array.isArray(bag) || bag.length !== 4) throw new RuleError("invalide");
      const sac = bag.map((x) => count(x, s.r.bag)); if (sum(sac) !== s.r.bag) throw new RuleError("sac-incomplet");
      return { sac };
    }
    if (flag(raw, "cueillir")) return { cueillir: true };
    const vers = asIndex(field(raw, "vers"), 3); if (!exits(s, s.walkers[i]!).includes(vers)) throw new RuleError("trop-loin-a-pied");
    return { vers };
  },
  demand(s, i, c) {
    if ("sac" in c) return null; if ("cueillir" in c) return { topic: null, difficulty: levelOf(s.base - 1) };
    const node = s.map[s.walkers[i]!.at + 1]![c.vers]!; return { topic: node.topic.id, difficulty: levelOf(s.base + (node.kind === 5 ? 1 : 0)) };
  },
  bot(s, i, r) {
    const w = s.walkers[i]!;
    if (s.round === 1) { const sac = [Math.ceil(s.r.bag * 0.6), 0, 0, 0]; for (let k = sac[0]!; k < s.r.bag; k++) sac[r.int(1, 3)]!++; return { sac }; }
    const left = s.steps - w.at, open = exits(s, w);
    if (w.bag[0]! <= 1 || (w.bag[0]! < left && r.next() < 0.3 && s.rounds - s.round > left)) return { cueillir: true };
    const fit = (x: number) => { const k = s.map[w.at + 1]![x]!.kind, t = TOOL[k]; return t === undefined ? 1 : w.bag[t]! > 0 ? 3 : 0.4; }, ws = open.map(fit); let x = r.next() * sum(ws);
    for (let k = 0; k < open.length; k++) if ((x -= ws[k]!) < 0) return { vers: open[k]! };
    return { vers: open[0]! };
  },
  shares: () => true,
  /** Chacun joue pour soi : les autres n'attendent pas ta réponse. */
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.round === 1) {
      const food = Math.ceil(s.r.bag * 0.6), usual = [food, Math.ceil((s.r.bag - food) / 3), Math.ceil((s.r.bag - food - 1) / 3), 0]; usual[3] = s.r.bag - sum(usual);
      // sans choix à temps, le village prépare un sac ordinaire
      s.walkers.forEach((w, i) => { const c = moves.find((m) => m.seat === i)?.choice; w.bag = c && "sac" in c ? [...c.sac] : [...usual]; });
      s.round++; ev.push({ k: "depart" }); return { state: s, events: ev, outcome: null };
    }
    const arrivals = new Map<string, number[]>();
    for (const m of [...moves].sort((a, b) => a.seat - b.seat)) {
      const c = m.choice, w = s.walkers[m.seat]!; if (w.state !== "route") continue;
      const ok = !!c && hit(m); if (ok) w.right++;
      if (!c) { ev.push({ k: "attend", s: m.seat }); continue; }
      if ("cueillir" in c) { if (ok) { w.bag[0]! += s.r.forage; ev.push({ k: "cueille", s: m.seat, n: s.r.forage }); } else ev.push({ k: "cueille-rate", s: m.seat }); continue; }
      if (!("vers" in c)) continue;
      if (!ok) { ev.push({ k: "egare", s: m.seat }); continue; }
      const col = w.at + 1, node = s.map[col]![c.vers]!, t = TOOL[node.kind]; let gain = node.worth;
      if (t !== undefined) { if (w.bag[t]! > 0) { w.bag[t]!--; gain *= 2; ev.push({ k: "outil", s: m.seat, t }); } else { w.bag[0]!--; ev.push({ k: "sans-outil", s: m.seat, t }); } }
      w.at = col; w.row = c.vers; w.path.push(c.vers); w.found++; w.points += node.first === null ? gain : Math.ceil(gain / 2); node.seen = true;
      ev.push({ k: "avance", s: m.seat, t: node.kind, o: col * 3 + c.vers, n: node.first === null ? gain : Math.ceil(gain / 2) });
      const key = `${col}/${c.vers}`; arrivals.set(key, [...(arrivals.get(key) ?? []), m.seat]);
      if (node.kind === 5) { w.state = "arrive"; w.points += s.r.arrival + (s.rounds - s.round); ev.push({ k: "region", s: m.seat }); }
    }
    // arrivés le même jour : le lieu porte le nom de celui qui a le moins de points, jamais du plus rapide
    for (const [key, who] of arrivals) { const [c, x] = key.split("/").map(Number), node = s.map[c!]![x!]!; if (node.first === null) { node.first = [...who].sort((a, b) => s.walkers[a]!.points - s.walkers[b]!.points || a - b)[0]!; ev.push({ k: "nomme", s: node.first, t: node.kind, o: c! * 3 + x! }); } }
    // une étape franchie mange un vivre ; une réponse ratée n'enlève rien, on reste seulement où l'on est
    for (const [i, w] of s.walkers.entries()) if (w.state === "route" && w.at > prev.walkers[i]!.at) { w.bag[0]!--; if (w.bag[0]! < 0) { w.bag[0] = 0; w.state = "rentre"; ev.push({ k: "rentre", s: i }); } }
    if (s.round >= s.rounds || s.walkers.every((w) => w.state !== "route")) {
      for (const w of s.walkers) if (w.state === "arrive") w.points += w.bag[0]! * s.r.spare;
      return { state: s, events: ev, outcome: end(s) };
    }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const w = seat === null ? null : s.walkers[seat]!, far = Math.max(-1, ...s.walkers.map((x) => x.at));
    // dans la brume, on ne distingue que l'étape suivante et les lieux déjà vus par quelqu'un
    const clear = (c: number, n: Node) => s.variant !== "brume" || n.seen || c <= (w ? w.at : far) + 1;
    return {
      round: s.round, rounds: s.rounds, steps: s.steps, packing: s.round === 1, bagMax: s.r.bag, forage: s.r.forage,
      map: s.map.map((col, c) => col.map((n) => ({ ...(clear(c, n) ? place(n.topic) : { topic: "", subject: "" }), kind: clear(c, n) ? n.kind : null, worth: clear(c, n) ? n.worth : null, first: n.first }))),
      walkers: s.walkers.map((x) => ({ at: x.at, row: x.row, points: x.points, found: x.found, state: x.state, path: [...x.path] })), mine: w && { bag: [...w.bag], exits: w.state === "route" && s.round > 1 ? exits(s, w) : [] },
    };
  },
};
function end(s: ExpeditionState) {
  const ok = s.walkers.some((w) => w.state === "arrive");
  return bilan({ reason: ok ? "region-decouverte" : "region-inconnue", scores: s.walkers.map((w) => w.points), won: (i) => s.walkers[i]!.state === "arrive", more: (i) => { const w = s.walkers[i]!; return Number(w.bag[0]! >= 2) + Number(s.map.filter((col) => col.some((n) => n.first === i)).length >= 3); }, close: (i) => s.walkers[i]!.at >= s.steps - 2 });
}
