/**
 * Duel des Égos (combat, un contre un). Chacun impose à l'autre sa matière forte.
 *
 * D'abord on choisit sa matière forte. Ensuite, à chaque échange, on répond à ce que l'autre vient
 * d'imposer, et on prépare ce qu'il devra affronter : un sujet de sa main, et une mise. Il échoue :
 * son ego fond d'autant. Il réussit : c'est le nôtre. Miser gros rend la question plus dure pour
 * lui, donc plus sûre pour nous, mais le retour fait plus mal. Une matière forte percée perd son
 * bonus. À zéro, l'ego est brisé.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { between, stars } from "./commun";

export const EgosRules = z.object({
  rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(8).default(5), ego: z.int().min(40).max(300).default(100),
  hurt: z.int().min(3).max(30).default(9), back: z.int().min(0).max(30).default(7), strong: z.number().min(1).max(3).default(1.5), uses: z.int().min(1).max(8).default(3), nerve: z.number().min(1).max(3).default(1.75),
});
type R = z.infer<typeof EgosRules>;
type Card = { topic: Topic; uses: number; forte: boolean; pierced: boolean };
type Trap = { topic: Topic; stake: number; forte: boolean; card: number };
type Player = { ego: number; offer: Topic[]; hand: Card[]; nerve: number; trap: Trap | null; right: number; pierced: number; out: boolean };
export type EgosState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; rival: number[]; players: Player[] };
export type EgosChoice = { forte: number } | { impose: number; mise: number } | { dernier: true };
type CardView = { topic: string; subject: string; uses: number; forte: boolean; pierced: boolean };
export type EgosView = {
  round: number; rounds: number; phase: "forte" | "echange" | "dernier"; me: number | null; rival: number | null; max: number; offer: { topic: string; subject: string }[]; hand: CardView[]; nerve: number;
  /** Ce que l'autre vient de m'imposer. */ trap: { topic: string; subject: string; stake: number; forte: boolean } | null; rivalHand: CardView[] | null;
  players: { ego: number; rival: number; out: boolean; /** Matière forte, une fois montrée. */ forte: string | null }[];
};
const phase = (s: EgosState) => (s.round === 0 ? "forte" : s.round >= s.rounds ? "dernier" : "echange");
const show = (c: Card): CardView => ({ topic: c.topic.label, subject: c.topic.subject, uses: c.uses, forte: c.forte, pierced: c.pierced });

export const egos: Engine<EgosState, EgosChoice, EgosView, R> = {
  rules: EgosRules, variants: ["classique", "ouvert"], seats: { min: 2, max: 40, fill: 2 }, teams: 0,
  room: (n) => Math.max(2, n + (n % 2)),
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 0, rounds, rival: o.seats.map((_, i) => ((i ^ 1) < n ? i ^ 1 : 0)),
      players: o.seats.map(() => ({ ego: o.rules.ego, offer: drawTopics(o.topics, 4, r), hand: [], nerve: Math.round(rounds * o.rules.nerve), trap: null, right: 0, pierced: 0, out: false })),
    };
  },
  clock: (s) => ({ round: s.round + 1, rounds: s.rounds + 1 }),
  active: (s, i) => !s.players[i]!.out,
  check(s, i, raw) {
    const p = s.players[i]!, ph = phase(s);
    if (ph === "forte") return { forte: asIndex(field(raw, "forte"), p.offer.length) };
    if (ph === "dernier") { if (field(raw, "dernier") !== true) throw new RuleError("invalide"); return { dernier: true }; }
    const k = asIndex(field(raw, "impose"), p.hand.length), mise = between(raw, "mise", 1, 3);
    if (p.hand[k]!.uses <= 0) throw new RuleError("carte-usee");
    if (mise > 1 && mise - 1 > p.nerve) throw new RuleError("plus-de-nerf");
    return { impose: k, mise };
  },
  demand(s, i, c) { const t = s.players[i]!.trap; return "forte" in c || !t ? null : { topic: t.topic.id, difficulty: levelOf(s.base + (t.stake >= 3 ? 1 : 0)) }; },
  bot(s, i, r) {
    const p = s.players[i]!, ph = phase(s);
    if (ph === "forte") return { forte: r.int(0, p.offer.length - 1) };
    if (ph === "dernier") return { dernier: true };
    const ok = p.hand.map((_, k) => k).filter((k) => p.hand[k]!.uses > 0), strong = ok.find((k) => p.hand[k]!.forte && !p.hand[k]!.pierced), top = Math.min(3, 1 + p.nerve);
    return { impose: strong !== undefined && r.next() < 0.5 ? strong : r.pick(ok), mise: r.int(1, top) };
  },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), ph = phase(s);
    if (ph === "forte") {
      s.players.forEach((p, i) => { const c = by.get(i)?.choice, k = c && "forte" in c ? c.forte : 0; p.hand = [p.offer[k]!, ...p.offer.filter((_, j) => j !== k).slice(0, 3)].map((topic, j) => ({ topic, uses: s.r.uses, forte: j === 0, pierced: false })); });
      // premier choc : chacun reçoit la matière forte de l'autre
      s.players.forEach((p, i) => { const h = s.players[s.rival[i]!]!.hand[0]!; p.trap = { topic: h.topic, stake: 1, forte: true, card: 0 }; ev.push({ k: "forte", s: i, x: p.hand[0]!.topic.subject }); });
      s.players.forEach((p) => { p.hand[0]!.uses--; });
      s.round = 1; return { state: s, events: ev, outcome: null };
    }
    const lost = s.players.map(() => 0), ok = (i: number) => { const m = by.get(i); return !!m?.choice && hit(m); };
    prev.players.forEach((p, i) => {
      if (p.out || !p.trap) return;
      const m = by.get(i), foe = s.rival[i]!, t = p.trap, good = !!m?.choice && hit(m);
      if (good) { s.players[i]!.right++; const n = s.r.back * t.stake; if (s.rival[foe] === i) lost[foe]! += n; ev.push({ k: "tient", s: i, o: foe, n, t: t.stake }); const c = s.players[foe]!.hand[t.card]!; if (t.forte && !c.pierced && s.rival[foe] === i) { c.pierced = true; s.players[i]!.pierced++; ev.push({ k: "percee", s: i, o: foe, x: t.topic.subject }); } }
      // à deux ratés, rien ne part : seul un adversaire qui a réussi frappe
      else if (!ok(foe)) ev.push({ k: "rate", s: i });
      else { const n = Math.round(s.r.hurt * t.stake * (t.forte ? s.r.strong : 1)); lost[i]! += n; ev.push({ k: "touche", s: foe, o: i, n, t: t.stake }); }
    });
    s.players.forEach((p, i) => { p.ego = Math.max(0, p.ego - lost[i]!); p.trap = null; });
    if (ph === "echange") prev.players.forEach((p, i) => {
      if (p.out) return;
      const c = by.get(i)?.choice, me = s.players[i]!, foe = s.players[s.rival[i]!]!, k = c && "impose" in c ? c.impose : Math.max(0, me.hand.findIndex((x) => x.uses > 0)), stake = c && "impose" in c ? c.mise : 1, card = me.hand[k]!;
      card.uses = Math.max(0, card.uses - 1); me.nerve = Math.max(0, me.nerve - (stake - 1));
      if (s.rival[s.rival[i]!] === i) foe.trap = { topic: card.topic, stake, forte: card.forte && !card.pierced, card: k };
      if (me.hand.every((x) => x.uses <= 0)) for (const x of me.hand) x.uses = 1;
    });
    // un siège impair affronte le premier sans que celui-ci le subisse : il reçoit aussi ses pièges
    s.players.forEach((p, i) => { const f = s.rival[i]!; if (s.rival[f] !== i && !p.out && ph === "echange") { const h = s.players[f]!.hand; p.trap = { topic: h[s.round % h.length]!.topic, stake: 1 + (s.round % 2), forte: false, card: 0 }; } });
    s.players.forEach((p, i) => { const f = s.players[s.rival[i]!]!; if (!prev.players[i]!.out && (p.ego === 0 || f.ego === 0)) { p.out = true; if (p.ego === 0) ev.push({ k: "brise", s: s.rival[i]!, o: i }); } });
    if (s.round >= s.rounds || s.players.every((p) => p.out)) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.players[seat]!, foe = seat === null ? null : s.rival[seat]!;
    return {
      round: s.round, rounds: s.rounds, phase: phase(s), me: seat, rival: foe, max: s.r.ego, offer: s.round === 0 && me ? me.offer.map((t) => ({ topic: t.label, subject: t.subject })) : [], hand: me ? me.hand.map(show) : [], nerve: me?.nerve ?? 0,
      trap: me?.trap ? { topic: me.trap.topic.label, subject: me.trap.topic.subject, stake: me.trap.stake, forte: me.trap.forte } : null,
      rivalHand: s.variant === "ouvert" && foe !== null && s.round > 0 ? s.players[foe]!.hand.map(show) : null,
      players: s.players.map((p, i) => ({ ego: p.ego, rival: s.rival[i]!, out: p.out, forte: s.round > 0 ? p.hand[0]?.topic.subject ?? null : null })),
    };
  },
};

function end(s: EgosState): Outcome {
  const wins = (i: number) => { const a = s.players[i]!, b = s.players[s.rival[i]!]!; return a.ego !== b.ego ? a.ego > b.ego : a.right > b.right; }, tie = (i: number) => !wins(i) && !wins(s.rival[i]!) && s.rival[s.rival[i]!] === i;
  const won = s.players.map((_, i) => wins(i));
  return { won: won.some(Boolean), reason: won.some(Boolean) ? "ego-debout" : "egalite", results: s.players.map((p, i) => ({ seat: i, won: won[i]!, rank: won[i] || tie(i) ? 1 : 2, score: p.ego + 10 * p.right, stars: tie(i) ? 1 : stars(won[i]!, p.pierced > 0, p.ego >= s.r.ego * 0.5) })) };
}
