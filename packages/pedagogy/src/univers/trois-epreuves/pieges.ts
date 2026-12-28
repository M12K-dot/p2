/**
 * Champ des Pièges (exploration). Une pierre après l'autre, sur un champ où certaines
 * s'effondrent.
 *
 * Avant de poser le pied, on lit la copie gravée sur la pierre : juste, la pierre tient ; fausse,
 * elle est piégée. Bien juger, c'est avancer sur une pierre sûre ou marquer un piège pour toute
 * l'équipe. Prendre un piège pour une pierre sûre coûte un souffle. Hésiter devant une pierre
 * sûre coûte la manche. On peut aussi passer là où un équipier est déjà passé.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { equipe, equipes, etoiles, membres, memeEquipe, campActif } from "./trio";

export const PiegesRules = z.object({ rows: z.int().min(3).max(10).default(6), shortRows: z.int().min(3).max(8).default(4), breath: z.int().min(1).max(5).default(3), slack: z.int().min(2).max(12).default(5) });
type R = z.infer<typeof PiegesRules>;
export const LARGE = 4;
type Vu = "sure" | "piege" | null;
type Marcheur = { row: number; col: number; breath: number; found: number; right: number; out: boolean; arrived: number | null };
export type PiegesState = { r: R; base: Difficulty; round: number; rounds: number; rows: number; topics: Topic[]; topicOf: number[]; trap: boolean[]; seen: Vu[][]; agents: Marcheur[]; /** Places tenues par des guerriers. */ bots: boolean[] };
export type PiegesChoice = { pierre: number };
export type PiegesView = {
  round: number; rounds: number; rows: number; width: number; mine: number | null; stones: { topic: string; subject: string; seen: Vu }[]; exits: number[];
  agents: { row: number; col: number; breath: number; found: number; out: boolean; arrived: boolean }[];
};
const cell = (row: number, col: number) => row * LARGE + col;
/** Pierres à portée : la rangée suivante, une colonne d'écart au plus. Du bord, toute la première rangée. */
const portee = (s: Pick<PiegesState, "rows">, a: { row: number; col: number }) => (a.row >= s.rows - 1 ? [] : [...Array(LARGE).keys()].filter((c) => a.row < 0 || Math.abs(c - a.col) <= 1).map((c) => cell(a.row + 1, c)));

export const pieges: Engine<PiegesState, PiegesChoice, PiegesView, R> = {
  rules: PiegesRules, variants: ["classique", "mine"], seats: { min: 1, max: 30, fill: 3 }, by: 3, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rows = o.short ? o.rules.shortRows : o.rules.rows, topics = drawTopics(o.topics, 6, r), trap = Array.from({ length: rows * LARGE }, () => r.next() < (o.variant === "mine" ? 0.68 : 0.5));
    // deux chemins sûrs, qui se touchent de rangée en rangée
    for (let k = 0; k < 2; k++) { let c = r.int(0, LARGE - 1); for (let row = 0; row < rows; row++) { trap[cell(row, c)] = false; c = Math.max(0, Math.min(LARGE - 1, c + r.int(-1, 1))); } }
    // une rangée sans piège n'apprendrait rien
    for (let row = 0; row < rows; row++) if (![...Array(LARGE).keys()].some((c) => trap[cell(row, c)])) { const c = r.int(0, 1) * (LARGE - 1); if (row === 0 || row === rows - 1) trap[cell(row, c)] = true; }
    return { r: o.rules, base: o.difficulty, round: 1, rounds: rows + o.rules.slack, rows, topics, topicOf: trap.map(() => r.int(0, topics.length - 1)), trap, seen: Array.from({ length: equipes(o.seats.length) }, () => trap.map(() => null)), agents: o.seats.map((_, i) => ({ row: -1, col: 1 + (i % 2), breath: o.rules.breath, found: 0, right: 0, out: false, arrived: null })), bots: o.seats.map((x) => x.bot) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => !s.agents[i]!.out && s.agents[i]!.arrived === null,
  check(s, i, raw) {
    const p = asIndex(field(raw, "pierre"), s.trap.length);
    if (!portee(s, s.agents[i]!).includes(p)) throw new RuleError("hors-de-portee");
    if (s.seen[equipe(i)]![p] === "piege") throw new RuleError("piege-connu");
    return { pierre: p };
  },
  demand(s, i, c) {
    const topic = s.topics[s.topicOf[c.pierre]!]!.id;
    if (s.seen[equipe(i)]![c.pierre] === "sure") return { topic, difficulty: levelOf(s.base - 1) };
    return { topic, difficulty: s.base, copy: !s.trap[c.pierre] };
  },
  bot(s, i, r) {
    const seen = s.seen[equipe(i)]!, near = portee(s, s.agents[i]!).filter((p) => seen[p] !== "piege"), sure = near.filter((p) => seen[p] === "sure");
    if (!near.length) return { pierre: portee(s, s.agents[i]!)[0]! };
    return { pierre: sure.length && r.next() < 0.8 ? sure[0]! : near[(i + r.int(0, 1)) % near.length]! };
  },
  shares: memeEquipe,
  camp: (s, i) => campActif(s.bots, i, (x) => pieges.active(s, x)),
  resolve(prev, moves) {
    const s = clone(prev), n = s.agents.length, ev: Ev[] = [];
    for (const m of moves) {
      const c = m.choice; if (!c) continue;
      const a = s.agents[m.seat]!, k = equipe(m.seat), known = prev.seen[k]![c.pierre] === "sure", trap = s.trap[c.pierre]!, go = () => { a.row = Math.floor(c.pierre / LARGE); a.col = c.pierre % LARGE; };
      if (hit(m)) a.right++;
      if (known) { if (hit(m)) { go(); ev.push({ k: "suit", s: m.seat, t: c.pierre }); } else ev.push({ k: "glisse", s: m.seat, t: c.pierre }); }
      else if (hit(m)) { a.found++; s.seen[k]![c.pierre] = trap ? "piege" : "sure"; if (trap) ev.push({ k: "desamorce", s: m.seat, t: c.pierre }); else { go(); ev.push({ k: "passe", s: m.seat, t: c.pierre }); } }
      else if (trap) { a.breath--; s.seen[k]![c.pierre] = "piege"; ev.push({ k: "effondre", s: m.seat, t: c.pierre }); if (a.breath <= 0) { a.out = true; ev.push({ k: "sorti", s: m.seat }); } }
      else ev.push({ k: "hesite", s: m.seat, t: c.pierre });
      if (a.row === s.rows - 1 && a.arrived === null) { a.arrived = s.round; ev.push({ k: "arrive", s: m.seat }); }
    }
    // une rangée entièrement marquée devant soi : on recule d'un pas, jamais d'impasse
    s.agents.forEach((a, i) => { const p = portee(s, a); if (!a.out && a.arrived === null && p.length && p.every((x) => s.seen[equipe(i)]![x] === "piege")) { a.row = Math.max(-1, a.row - 1); a.col = a.row < 0 ? 1 : safeCol(s, a.row, a.col); ev.push({ k: "recule", s: i }); } });
    const over = s.agents.every((a) => a.out || a.arrived !== null);
    if (!over && s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    if (!over) ev.push({ k: "brume-tombe" });
    return { state: s, events: ev, outcome: end(s, n) };
  },
  view(s, seat) {
    const mine = seat === null ? null : equipe(seat), seen = mine === null ? s.trap.map(() => null) : s.seen[mine]!, a = seat === null ? null : s.agents[seat]!;
    return {
      round: s.round, rounds: s.rounds, rows: s.rows, width: LARGE, mine, stones: s.topicOf.map((t, i) => ({ topic: s.topics[t]!.label, subject: s.topics[t]!.subject, seen: seen[i]! })), exits: a && !a.out && a.arrived === null ? portee(s, a).filter((p) => seen[p] !== "piege") : [],
      agents: s.agents.map((x) => ({ row: x.row, col: x.col, breath: x.breath, found: x.found, out: x.out, arrived: x.arrived !== null })),
    };
  },
};
/** Une pierre sûre de cette rangée, la plus proche : c'est là qu'on se remet debout. */
function safeCol(s: PiegesState, row: number, col: number): number { return [...Array(LARGE).keys()].filter((c) => !s.trap[cell(row, c)]).sort((a, b) => Math.abs(a - col) - Math.abs(b - col))[0] ?? col; }

function end(s: PiegesState, n: number): Outcome {
  const val = s.agents.map((a) => (a.arrived !== null ? 1000 - a.arrived * 20 : (a.row + 1) * 20) + a.found * 3 + a.breath), rank = val.map((v) => 1 + val.filter((x) => x > v).length), won = s.agents.some((a) => a.arrived !== null);
  return { won, reason: won ? "champ-traverse" : "champ-ferme", results: s.agents.map((a, i) => { const ok = a.arrived !== null, team = membres(n, equipe(i)).every((x) => s.agents[x]!.arrived !== null); return { seat: i, won: ok, rank: rank[i]!, score: (ok ? 40 : (a.row + 1) * 4) + a.found * 4 + a.breath * 3, stars: etoiles(ok, a.breath === s.r.breath, team) }; }) };
}
