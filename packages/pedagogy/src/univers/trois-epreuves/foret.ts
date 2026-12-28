/**
 * Forêt de la Mort (exploration). Une équipe de trois traverse la forêt jusqu'à la tour, avec
 * des vivres comptés.
 *
 * À chaque manche, chacun propose un chemin et répond à la question de la clairière visée.
 * L'équipe suit le chemin qui réunit le plus de réponses justes. Aucune juste : elle tourne en
 * rond. Marcher coûte un vivre ; une clairière dangereuse en prend plus si moins de
 * deux équipiers sur trois répondent juste. On peut s'arrêter une fois par clairière pour cueillir. Un raccourci
 * saute une étape, avec une question plus dure.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { equipe, equipes, etoiles, membres, memeEquipe, rangs, releve } from "./trio";

export const ForetRules = z.object({ depth: z.int().min(4).max(10).default(7), shortDepth: z.int().min(3).max(8).default(5), food: z.int().min(0).max(8).default(1), berries: z.int().min(1).max(4).default(2), /** En dessous de cette part de réponses justes, la clairière prend des vivres. */ nerve: z.number().min(0.2).max(1).default(0.67), slack: z.int().min(2).max(10).default(5) });
type R = z.infer<typeof ForetRules>;
export type Clairiere = { col: number; row: number; rows: number; topic: number; danger: number; food: number; next: number[] };
type Equipe = { at: number; food: number; picked: number[]; path: number[]; arrived: number | null; out: boolean };
export type ForetState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; map: Clairiere[]; goal: number; teams: Equipe[]; agents: { right: number; led: number }[] };
export type ForetChoice = { to: number } | { cueillir: true };
export type ForetView = {
  round: number; rounds: number; goal: number; foodMax: number; mine: number | null; map: { col: number; row: number; rows: number; topic: string; subject: string; danger: number | null; food: number; next: number[] }[];
  teams: { at: number; food: number; path: number[]; arrived: boolean; out: boolean }[]; exits: number[]; canPick: boolean; agents: { right: number }[];
};

function plan(depth: number, r: Rng, topics: number): Clairiere[] {
  const map: Clairiere[] = [], cols: number[][] = [];
  for (let col = 0; col <= depth; col++) { const rows = col === 0 || col === depth ? 1 : r.int(2, 3), ids: number[] = []; for (let row = 0; row < rows; row++) { ids.push(map.length); map.push({ col, row, rows, topic: r.int(0, topics - 1), danger: col === 0 || col === depth ? 0 : r.pick([0, 2, 2, 3, 3, 4]), food: col === 0 || col === depth ? 0 : r.next() < 0.45 ? 1 : 0, next: [] }); } cols.push(ids); }
  for (let col = 0; col < depth; col++) {
    const a = cols[col]!, b = cols[col + 1]!, place = (i: number, n: number, m: number) => Math.min(m - 1, Math.floor(((i + 0.5) / n) * m));
    a.forEach((x, i) => { const k = place(i, a.length, b.length); map[x]!.next.push(b[k]!); const other = b[k + (r.next() < 0.5 ? 1 : -1)]; if (other !== undefined) map[x]!.next.push(other); });
    b.forEach((y, i) => { if (!a.some((x) => map[x]!.next.includes(y))) map[a[place(i, b.length, a.length)]!]!.next.push(y); });
    // au plus un raccourci par étape, jamais jusqu'à la tour
    if (col > 0 && col + 2 < depth && r.next() < 0.6) { const x = r.pick(a); map[x]!.next.push(r.pick(cols[col + 2]!)); }
  }
  for (const c of map) c.next = [...new Set(c.next)].sort((x, y) => x - y);
  return map;
}
/** Un chemin saute-t-il une étape ? */
export const raccourci = (map: readonly { col: number }[], a: number, b: number) => map[b]!.col - map[a]!.col > 1;

export const foret: Engine<ForetState, ForetChoice, ForetView, R> = {
  rules: ForetRules, variants: ["classique", "brume"], seats: { min: 1, max: 30, fill: 3 }, by: 3, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), depth = o.short ? o.rules.shortDepth : o.rules.depth, topics = drawTopics(o.topics, 6, r), map = plan(depth, r, topics.length);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: depth + o.rules.slack, topics, map, goal: map.length - 1, teams: Array.from({ length: equipes(o.seats.length) }, () => ({ at: 0, food: depth + o.rules.food, picked: [], path: [0], arrived: null, out: false })), agents: o.seats.map(() => ({ right: 0, led: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => { const t = s.teams[equipe(i)]!; return t.arrived === null && !t.out; },
  check(s, i, raw) {
    const t = s.teams[equipe(i)]!, here = s.map[t.at]!;
    if (field(raw, "cueillir") === true) { if (!here.food || t.picked.includes(t.at)) throw new RuleError("rien-a-cueillir"); return { cueillir: true }; }
    const to = asIndex(field(raw, "to"), s.map.length);
    if (!here.next.includes(to)) throw new RuleError("pas-de-chemin");
    return { to };
  },
  demand(s, i, c) { if ("cueillir" in c) return { topic: null, difficulty: levelOf(s.base - 1) }; return { topic: s.topics[s.map[c.to]!.topic]!.id, difficulty: levelOf(s.base + (raccourci(s.map, s.teams[equipe(i)]!.at, c.to) ? 1 : 0)) }; },
  bot(s, i, r) {
    const t = s.teams[equipe(i)]!, here = s.map[t.at]!, left = s.map[s.goal]!.col - here.col;
    if (here.food && !t.picked.includes(t.at) && t.food <= left + 1) return { cueillir: true };
    const cost = (x: number) => (s.variant === "brume" ? 1.5 : s.map[x]!.danger) * 0.5 - (raccourci(s.map, t.at, x) ? 0.9 : 0) - s.map[x]!.food * 0.3;
    return { to: r.next() < 0.88 ? [...here.next].sort((a, b) => cost(a) - cost(b) || a - b)[0]! : r.pick(here.next) };
  },
  shares: memeEquipe,
  resolve(prev, moves) {
    const s = clone(prev), n = s.agents.length, { joue, ev } = releve(moves, equipe, (k) => membres(n, k));
    s.teams.forEach((t, k) => {
      if (t.arrived !== null || t.out) return;
      const here = joue.filter((m) => equipe(m.seat) === k), good = here.filter((m) => m.choice && hit(m)), size = membres(n, k).length; good.forEach((m) => s.agents[m.seat]!.right++);
      if (!good.length) { t.food--; ev.push({ k: "tourne", t: k }); }
      else {
        const key = (c: ForetChoice) => ("to" in c ? c.to : -1), votes = new Map<number, { n: number; w: number; first: number }>();
        for (const m of good) { const x = key(m.choice!), v = votes.get(x) ?? { n: 0, w: 0, first: m.seat }; v.n++; v.w += m.strength; votes.set(x, v); }
        const [to, v] = [...votes].sort((a, b) => b[1].n - a[1].n || b[1].w - a[1].w || a[1].first - b[1].first)[0]!;
        for (const m of good) if (key(m.choice!) === to) s.agents[m.seat]!.led++;
        if (to < 0) { t.picked.push(t.at); t.food += s.r.berries; ev.push({ k: "cueille", t: k, s: v.first, n: s.r.berries }); }
        else {
          const d = s.map[to]!.danger, hurt = size > 1 && good.length / size < s.r.nerve - 0.01 ? d : 0; t.food -= 1 + hurt; t.at = to; t.path.push(to); for (const m of good) if (key(m.choice!) === to) ev.push({ k: "guide", s: m.seat }); ev.push({ k: "marche", t: k, s: v.first, o: to });
          if (hurt) ev.push({ k: "attaque", t: k, n: hurt }); else if (d) ev.push({ k: "evite", t: k });
          if (to === s.goal) { t.arrived = s.round; t.food = Math.max(0, t.food); ev.push({ k: "tour", t: k }); }
        }
      }
      if (t.arrived === null && t.food <= 0) { t.food = 0; t.out = true; ev.push({ k: "affame", t: k }); }
    });
    const over = s.teams.every((t) => t.arrived !== null || t.out), late = s.round >= s.rounds;
    if (!over && !late) { s.round++; return { state: s, events: ev, outcome: null }; }
    if (!over) ev.push({ k: "nuit" });
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, seat) {
    const mine = seat === null ? null : equipe(seat), t = mine === null ? null : s.teams[mine]!, fog = s.variant === "brume";
    return {
      round: s.round, rounds: s.rounds, goal: s.goal, foodMax: s.map[s.goal]!.col + s.r.food, mine,
      map: s.map.map((c, i) => ({ col: c.col, row: c.row, rows: c.rows, topic: s.topics[c.topic]!.label, subject: s.topics[c.topic]!.subject, danger: fog && !(t?.path.includes(i)) ? null : c.danger, food: s.teams.length && t?.picked.includes(i) ? 0 : c.food, next: [...c.next] })),
      teams: s.teams.map((x) => ({ at: x.at, food: x.food, path: [...x.path], arrived: x.arrived !== null, out: x.out })), exits: t && t.arrived === null && !t.out ? [...s.map[t.at]!.next] : [], canPick: !!t && !!s.map[t.at]!.food && !t.picked.includes(t.at), agents: s.agents.map((a) => ({ right: a.right })),
    };
  },
};

function end(s: ForetState): Outcome {
  const val = s.teams.map((t) => (t.arrived !== null ? 100 - t.arrived * 3 + t.food : s.map[t.at]!.col)), rank = rangs(val), won = s.teams.some((t) => t.arrived !== null);
  return { won, reason: won ? "tour-atteinte" : "foret-gagne", results: s.agents.map((a, i) => { const t = s.teams[equipe(i)]!, ok = t.arrived !== null && a.right > 0; return { seat: i, won: ok, rank: rank[equipe(i)]!, score: (ok ? 40 + t.food * 5 : s.map[t.at]!.col * 3) + a.right * 2, stars: etoiles(ok, t.food >= 2, t.food >= 4) }; }) };
}
