/**
 * Revanche (ligue, un contre un). Un match aller, un match retour, et on ne rejoue que ce qu'on a raté.
 *
 * À l'aller, quatre notions sont sur le terrain, choisies d'abord parmi celles que l'élève a
 * manquées ces derniers temps. On les joue dans l'ordre qu'on veut, en tir placé ou en tir forcé.
 * Au retour, chacun revient sur SES notions ratées, et les reprendre compte double. Rien à
 * reprendre ? On joue celles de l'autre, au prix simple.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { oneOf, rankBy, stars } from "./commun";

export const RevancheRules = z.object({ notions: z.int().min(2).max(8).default(5), shortNotions: z.int().min(2).max(6).default(3), placed: z.int().min(1).max(10).default(2), forced: z.int().min(1).max(15).default(3), regain: z.number().min(1).max(4).default(2) });
type R = z.infer<typeof RevancheRules>;
type Notion = { topic: Topic; /** À l'aller : réussie, ratée, ou pas encore jouée. */ first: boolean | null; back: boolean | null };
type Player = { list: Notion[]; score: [number, number]; right: number; regained: number };
export type RevancheState = { r: R; variant: string; base: Difficulty; leg: 1 | 2; round: number; rounds: number; rival: number[]; players: Player[]; /** Notions tirées de vraies erreurs récentes. */ known: number };
export type RevancheChoice = { notion: number; act: "place" | "force" };
type NotionView = { topic: string; subject: string; state: "neuve" | "reussie" | "ratee" | "reprise" | "perdue"; mine: boolean };
export type RevancheView = { leg: 1 | 2; round: number; rounds: number; me: number | null; rival: number | null; notions: NotionView[]; /** Ce que je peux jouer maintenant, et ce que ça vaut. */ open: { at: number; double: boolean }[]; known: number; theirs: NotionView[]; players: { first: number; back: number; rival: number }[] };
const pairOf = (n: number, i: number) => ((i ^ 1) < n ? i ^ 1 : 0);
/** Au retour, la liste d'un joueur : ses notions ratées, sinon celles de l'autre, sinon tout ce qui reste. */
function openOf(s: RevancheState, i: number): { at: number; double: boolean }[] {
  const p = s.players[i]!, idx = p.list.map((_, k) => k);
  if (s.leg === 1) return idx.filter((k) => p.list[k]!.first === null).map((at) => ({ at, double: false }));
  const mine = idx.filter((k) => p.list[k]!.first === false && p.list[k]!.back !== true); if (mine.length) return mine.map((at) => ({ at, double: true }));
  const foe = s.players[s.rival[i]!]!, theirs = idx.filter((k) => foe.list[k]!.first === false && p.list[k]!.back === null); return (theirs.length ? theirs : idx).map((at) => ({ at, double: false }));
}
const stateOf = (n: Notion): NotionView["state"] => (n.first === null ? "neuve" : n.first ? "reussie" : n.back === true ? "reprise" : n.back === false ? "perdue" : "ratee");

export const revanche: Engine<RevancheState, RevancheChoice, RevancheView, R> = {
  rules: RevancheRules, variants: ["classique", "miroir-des-erreurs"], seats: { min: 2, max: 40, fill: 2 }, teams: 0, recall: true,
  room: (n) => Math.max(2, n + (n % 2)),
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, k = o.short ? o.rules.shortNotions : o.rules.notions, missed = r.shuffle(o.topics.filter((t) => o.missed?.includes(t.id))).slice(0, k), more = drawTopics(o.topics, Math.min(o.topics.length, k + missed.length), r).filter((t) => !missed.includes(t)), list = [...missed, ...more]; while (list.length < k) list.push(o.topics[list.length % o.topics.length]!);
    const topics = r.shuffle(list.slice(0, k));
    return { r: o.rules, variant: o.variant, base: o.difficulty, leg: 1, round: 1, rounds: k, rival: o.seats.map((_, i) => pairOf(n, i)), known: missed.length, players: o.seats.map(() => ({ list: topics.map((topic) => ({ topic, first: null, back: null })), score: [0, 0], right: 0, regained: 0 })) };
  },
  clock: (s) => ({ round: (s.leg - 1) * s.rounds + s.round, rounds: s.rounds * 2 }),
  active: () => true,
  check(s, i, raw) {
    const at = asIndex(field(raw, "notion"), s.players[i]!.list.length), act = oneOf(raw, "act", ["place", "force"] as const); if (!openOf(s, i).some((x) => x.at === at)) throw new RuleError("notion-fermee"); return { notion: at, act };
  },
  demand: (s, i, c) => ({ topic: s.players[i]!.list[c.notion]!.topic.id, difficulty: levelOf(s.base + (c.act === "force" ? 1 : 0)) }),
  bot(s, i, r) { return { notion: r.pick(openOf(s, i)).at, act: r.next() < 0.4 ? "force" : "place" }; },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], leg = (s.leg - 1) as 0 | 1;
    s.players.forEach((p, i) => {
      const m = moves.find((x) => x.seat === i), open = openOf(prev, i), c = m?.choice, at = c ? c.notion : open[0]!.at, dbl = open.find((x) => x.at === at)?.double ?? false, ok = !!c && hit(m!), n = p.list[at]!, value = !c ? 0 : (c.act === "force" ? s.r.forced : s.r.placed) * (dbl ? s.r.regain : 1);
      if (leg === 0) n.first = ok; else n.back = ok;
      if (ok) { p.right++; p.score[leg] += value; if (dbl) p.regained++; ev.push({ k: dbl ? "reprend" : c!.act === "force" ? "force" : "place", s: i, o: s.rival[i]!, n: value, x: n.topic.subject }); } else ev.push({ k: leg === 0 ? "manque" : "manque-encore", s: i, o: s.rival[i]!, x: n.topic.subject });
    });
    if (s.round < s.rounds) { s.round++; return { state: s, events: ev, outcome: null }; }
    if (s.leg === 2) return { state: s, events: ev, outcome: end(s) };
    s.leg = 2; s.round = 1;
    s.players.forEach((p, i) => { const n = p.list.filter((x) => x.first === false).length; ev.push({ k: n ? "a-reprendre" : "sans-faute", s: i, n }); });
    // miroir : chacun reçoit aussi les erreurs de l'autre
    if (s.variant === "miroir-des-erreurs") prev.players.forEach((_, i) => { const f = s.players[s.rival[i]!]!; s.players[i]!.list.forEach((n, k) => { if (n.first === true && prev.players[s.rival[i]!]!.list[k]!.first === false && f.list[k]!.first === false) n.first = false; }); });
    ev.push({ k: "retour" }); return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const show = (i: number): NotionView[] => s.players[i]!.list.map((n) => ({ topic: n.topic.label, subject: n.topic.subject, state: stateOf(n), mine: i === seat }));
    return { leg: s.leg, round: s.round, rounds: s.rounds, me: seat, rival: seat === null ? null : s.rival[seat]!, notions: seat === null ? [] : show(seat), open: seat === null ? [] : openOf(s, seat), known: seat === null ? 0 : s.known, theirs: seat === null ? [] : show(s.rival[seat]!), players: s.players.map((p, i) => ({ first: p.score[0], back: p.score[1], rival: s.rival[i]! })) };
  },
};

function end(s: RevancheState): Outcome {
  const sum = (i: number) => s.players[i]!.score[0] + s.players[i]!.score[1], cmp = (i: number) => { const f = s.rival[i]!; return sum(i) - sum(f) || s.players[i]!.right - s.players[f]!.right; }, won = (i: number) => cmp(i) > 0, tie = (i: number) => cmp(i) === 0;
  const ranks = rankBy(s.players.map((_, i) => [won(i) ? 2 : tie(i) ? 1 : 0]));
  return { won: s.players.some((_, i) => won(i)), reason: s.players.some((_, i) => won(i)) ? "revanche-jouee" : "egalite", results: s.players.map((p, i) => ({ seat: i, won: won(i), rank: won(i) || tie(i) ? 1 : Math.max(2, Math.min(2, ranks[i]!)), score: sum(i) * 3 + p.right, stars: tie(i) ? (p.right ? 1 : 0) : stars(won(i), p.score[0] < s.players[s.rival[i]!]!.score[0], p.list.every((n) => n.first || n.back)) })) };
}
