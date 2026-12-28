/**
 * Le Tribunal (enquête). Un dossier, dix pièces, trois métiers : accusation, défense, jury.
 *
 * Chaque pièce pèse d'un côté, et personne ne sait d'avance lequel. Un avocat PLAIDE une pièce :
 * bonne réponse, elle est lue à voix haute, et tant pis si elle sert l'autre camp. Il peut
 * d'abord l'ÉTUDIER pour lui seul. Un juré EXAMINE une pièce sans rien dire. Au verdict, les
 * jurés votent. Un juré gagne s'il a raison ; un avocat, si le jury le suit.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, sum, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { CASES, EXHIBITS } from "./affaire";

export const TribunalRules = z.object({
  rounds: z.int().min(3).max(10).default(6), shortRounds: z.int().min(3).max(8).default(4), pieces: z.int().min(6).max(12).default(10), shortPieces: z.int().min(6).max(12).default(8),
  weight: z.int().min(0).max(20).default(4), read: z.int().min(0).max(20).default(3), verdict: z.int().min(0).max(100).default(30),
});
type R = z.infer<typeof TribunalRules>;
export type Role = "accusation" | "defense" | "jury";
/** `w` : de -3 (à décharge) à 3 (à charge). */
export type Piece = { what: number; w: number; by: number | null };
type Seat = { role: Role; knows: number[]; points: number; right: number; vote: 0 | 1 | null };
export type TribunalState = { r: R; variant: string; base: Difficulty; affair: number; round: number; rounds: number; pieces: Piece[]; topics: Topic[]; seats: Seat[]; over: boolean };
export type TribunalChoice = { act: "plaider" | "etudier" | "examiner"; on: number } | { verdict: 0 | 1 };
export type TribunalView = {
  affair: number; round: number; rounds: number; phase: "audience" | "verdict"; mine: Role | null;
  /** `w` : lu par tous, ou connu de ce siège seul ; sinon null. */
  pieces: { what: number; topic: string; subject: string; w: number | null; by: number | null }[]; scale: number; agents: { role: Role; points: number; vote: 0 | 1 | null }[]; truth: number | null;
};
const voting = (s: TribunalState) => s.round > s.rounds;
const total = (s: TribunalState) => sum(s.pieces.map((p) => p.w));

export const tribunal: Engine<TribunalState, TribunalChoice, TribunalView, R> = {
  rules: TribunalRules, variants: ["classique", "huis-clos"], seats: { min: 3, max: 24, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, k = o.short ? o.rules.shortPieces : o.rules.pieces, side = Math.max(1, Math.floor(n / 5));
    const roles = r.shuffle(Array.from({ length: n }, (_, i): Role => (i < side ? "accusation" : i < 2 * side ? "defense" : "jury")));
    let w: number[]; do w = Array.from({ length: k }, () => r.pick([-3, -2, -2, -1, -1, 1, 1, 2, 2, 3])); while (Math.abs(sum(w)) < 2 || Math.abs(sum(w)) > 6 || w.filter((x) => x > 0).length < 3 || w.filter((x) => x < 0).length < 3);
    const what = r.shuffle(Array.from({ length: EXHIBITS }, (_, i) => i));
    return { r: o.rules, variant: o.variant, base: o.difficulty, affair: r.int(0, CASES - 1), round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, pieces: w.map((x, i) => ({ what: what[i]!, w: x, by: null })), topics: drawTopics(o.topics, k, r), seats: roles.map((role) => ({ role, knows: [], points: 0, right: 0, vote: null })), over: false };
  },
  clock: (s) => ({ round: Math.min(s.round, s.rounds + 1), rounds: s.rounds + 1 }),
  // au verdict, les avocats se sont tus
  active: (s, i) => !voting(s) || s.seats[i]!.role === "jury",
  check(s, i, raw) {
    const me = s.seats[i]!;
    if (voting(s)) return { verdict: asIndex(field(raw, "verdict"), 2) as 0 | 1 };
    const act = field(raw, "act"), on = asIndex(field(raw, "on"), s.pieces.length), p = s.pieces[on]!;
    if (act !== "plaider" && act !== "etudier" && act !== "examiner") throw new RuleError("invalide");
    if ((me.role === "jury") !== (act === "examiner")) throw new RuleError("pas-ton-role");
    if (p.by !== null) throw new RuleError("deja-lue");
    if (act !== "plaider" && me.knows.includes(on)) throw new RuleError("deja-connu");
    return { act, on };
  },
  demand: (s, _i, c) => ("on" in c ? { topic: s.topics[c.on]!.id, difficulty: c.act === "plaider" ? levelOf(s.base + 1) : s.base } : null),
  bot(s, i, r) {
    const me = s.seats[i]!, known = sum(s.pieces.map((p, k) => (p.by !== null || me.knows.includes(k) ? p.w : 0)));
    if (voting(s)) return { verdict: known > 0 ? 1 : known < 0 ? 0 : (r.int(0, 1) as 0 | 1) };
    const free = s.pieces.map((_, k) => k).filter((k) => s.pieces[k]!.by === null), dark = free.filter((k) => !me.knows.includes(k));
    if (me.role === "jury") return dark.length ? { act: "examiner", on: r.pick(dark) } : { act: "examiner", on: free[0] ?? 0 };
    const sign = me.role === "accusation" ? 1 : -1, good = free.filter((k) => me.knows.includes(k) && s.pieces[k]!.w * sign > 0).sort((a, b) => Math.abs(s.pieces[b]!.w) - Math.abs(s.pieces[a]!.w));
    if (good.length && (s.round >= s.rounds - 1 || r.next() < 0.6)) return { act: "plaider", on: good[0]! };
    return dark.length && s.round < s.rounds ? { act: "etudier", on: r.pick(dark) } : { act: "plaider", on: good[0] ?? r.pick(dark.length ? dark : free) };
  },
  // un banc avance ensemble : l'accusation, la défense, le jury
  camp: (s, i) => ["accusation", "defense", "jury"].indexOf(s.seats[i]!.role),
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    if (voting(s)) {
      for (const m of moves) if (m.choice && "verdict" in m.choice) s.seats[m.seat]!.vote = m.choice.verdict;
      const yes = s.seats.filter((x) => x.vote === 1).length, no = s.seats.filter((x) => x.vote === 0).length, guilty = yes === no ? null : yes > no, truth = total(s) > 0; s.over = true;
      // personne ne s'accorde : le doute profite à l'accusé
      const said = guilty === true;
      for (const x of s.seats) if (x.role === "jury" ? x.vote === Number(truth) : (x.role === "accusation") === said) x.points += s.r.verdict;
      ev.push({ k: said ? "condamne" : "acquitte", n: yes, t: no }, { k: (total(s) > 0) === said ? "verdict-juste" : "verdict-faux" });
      const pts = s.seats.map((x) => x.points), ranks = ranked(pts);
      const results = s.seats.map((x, i) => { const won = x.role === "jury" ? x.vote === Number(truth) : (x.role === "accusation") === said; return { seat: i, won, rank: ranks[i]!, score: pts[i]!, stars: (won ? clamp(1 + Number(x.right >= s.rounds * 0.6) + Number(x.right >= s.rounds - 1), 1, 3) : 0) as 0 | 1 | 2 | 3 }; });
      return { state: s, events: ev, outcome: { won: said === truth, reason: said === truth ? "justice-rendue" : "erreur-judiciaire", results } satisfies Outcome };
    }
    const read = new Map<number, number[]>();
    for (const m of moves) {
      const x = s.seats[m.seat]!, c = m.choice;
      if (!c || !("on" in c)) continue;
      if (!hit(m)) { ev.push(c.act === "plaider" ? { k: "objection", s: m.seat, t: c.on } : { k: "etude-ratee", s: m.seat, to: [m.seat] }); continue; }
      x.right++;
      if (c.act === "plaider") read.set(c.on, [...(read.get(c.on) ?? []), m.seat]);
      else { x.knows.push(c.on); x.points += s.r.read; ev.push({ k: "etudie", s: m.seat, t: c.on, n: s.pieces[c.on]!.w, to: [m.seat] }); }
    }
    for (const [on, who] of read) {
      const p = s.pieces[on]!; p.by = who[0]!;
      for (const k of who) { const x = s.seats[k]!, sign = x.role === "accusation" ? 1 : -1; if (p.w * sign > 0) x.points += Math.abs(p.w) * s.r.weight; ev.push({ k: p.w * sign > 0 ? "plaide" : "se-retourne", s: k, t: on, n: p.w }); }
    }
    s.round++;
    // tout est lu : inutile d'attendre pour voter
    if (s.pieces.every((p) => p.by !== null)) s.round = s.rounds + 1;
    if (voting(s)) ev.push({ k: "au-verdict" });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.seats[seat]!;
    return {
      affair: s.affair, round: Math.min(s.round, s.rounds + 1), rounds: s.rounds + 1, phase: voting(s) ? "verdict" : "audience", mine: me?.role ?? null,
      pieces: s.pieces.map((p, i) => ({ what: p.what, topic: s.topics[i]!.label, subject: s.topics[i]!.subject, w: s.over || p.by !== null || me?.knows.includes(i) ? p.w : null, by: p.by })), scale: sum(s.pieces.map((p) => (p.by !== null ? p.w : 0))),
      // « huis clos » : on ne sait pas qui siège où
      agents: s.seats.map((x, i) => ({ role: s.variant === "huis-clos" && !s.over && i !== seat ? "jury" : x.role, points: s.over || i === seat ? x.points : 0, vote: s.over ? x.vote : null })), truth: s.over ? total(s) : null,
    };
  },
};
