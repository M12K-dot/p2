/**
 * La Conférence de presse (enquête). Trois phrases sortent des micros ; la ville écoute.
 *
 * Pour chacune, il faut dire si c'est un FAIT (on peut le vérifier), une OPINION (quelqu'un juge)
 * ou une RUMEUR (personne ne sait d'où ça vient), ou répondre « je vérifie », qui ne rapporte ni ne
 * coûte rien. La question du micro choisi décide si l'on est entendu. Bien classé, la confiance de
 * la ville monte ; mal classé, elle tombe plus vite qu'elle n'est montée.
 *
 * Les phrases sont dans l'interface, sous des numéros ; leur nature n'est écrite qu'ici.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { MICS } from "./affaire";

/** 0 fait, 1 opinion, 2 rumeur. Les quinze dernières sont déguisées en autre chose. */
export const NATURE: readonly number[] = [0, 1, 2, 1, 0, 2, 0, 2, 1, 0, 1, 2, 2, 0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 2, 1, 1, 0, 2, 1, 2, 0, 2, 1, 0, 1, 2, 0, 1, 2, 0];
const PLAIN = 30, LINES = 3;
export const PresseRules = z.object({
  rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(10).default(6), start: z.int().min(1).max(20).default(6), goal: z.int().min(5).max(40).default(16), shortGoal: z.int().min(5).max(40).default(13),
  good: z.int().min(1).max(5).default(1), bad: z.int().min(0).max(8).default(2), word: z.int().min(0).max(20).default(4),
});
type R = z.infer<typeof PresseRules>;
type Desk = { trust: number; out: boolean; right: number; heard: number; past: { line: number; said: number }[] };
export type PresseState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; goal: number; program: number[][]; mics: Topic[][]; desks: Desk[]; over: boolean };
export type PresseChoice = { mic: number; sort: number[] };
export type PresseView = {
  round: number; rounds: number; goal: number; trust: number; max: number; lines: number[]; mics: { topic: string; subject: string }[]; closed: boolean;
  /** Ce que ce siège a classé, et la vraie nature, montrée après coup. */ past: { line: number; said: number; nature: number }[]; agents: { trust: number; out: boolean }[];
};
export const presse: Engine<PresseState, PresseChoice, PresseView, R> = {
  rules: PresseRules, variants: ["classique", "pieges"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, all = NATURE.map((_, i) => i), plain = r.shuffle(all.slice(0, PLAIN)), sly = r.shuffle(all.slice(PLAIN));
    // une phrase déguisée arrive à mi-parcours ; avec « pièges », il y en a presque partout
    const program = Array.from({ length: rounds }, (_, k) => { const want = o.variant === "pieges" ? 2 : k * 2 >= rounds ? 1 : 0, take = Array.from({ length: LINES }, (_, j) => (j < want ? sly.pop() ?? plain.pop() : plain.pop() ?? sly.pop())); return r.shuffle(take.map((x) => x ?? r.pick(all))); });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, goal: o.short ? o.rules.shortGoal : o.rules.goal, program, mics: Array.from({ length: rounds }, () => drawTopics(o.topics, MICS, r)), desks: o.seats.map(() => ({ trust: o.rules.start, out: false, right: 0, heard: 0, past: [] })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => !s.desks[i]!.out,
  check(_s, _i, raw) {
    const sort = field(raw, "sort"); if (!Array.isArray(sort) || sort.length !== LINES) throw new RuleError("invalide");
    return { mic: asIndex(field(raw, "mic"), MICS), sort: sort.map((x) => asIndex(x, 4)) };
  },
  demand: (s, _i, c) => ({ topic: s.mics[s.round - 1]![c.mic]!.id, difficulty: s.base }),
  bot(s, _i, r) { return { mic: r.int(0, MICS - 1), sort: s.program[s.round - 1]!.map((l) => (r.next() < (l < PLAIN ? 0.8 : 0.62) ? NATURE[l]! : r.next() < 0.35 ? 3 : r.int(0, 2))) }; },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], lines = s.program[s.round - 1]!;
    for (const m of moves) {
      const me = s.desks[m.seat]!, c = m.choice; if (!c) continue;
      if (!hit(m)) { ev.push({ k: "micro-coupe", s: m.seat, to: [m.seat] }); continue; }
      me.heard++;
      const good = lines.filter((l, k) => c.sort[k] === NATURE[l]).length, bad = lines.filter((l, k) => c.sort[k] !== 3 && c.sort[k] !== NATURE[l]).length;
      for (const [k, line] of lines.entries()) { me.past.push({ line, said: c.sort[k]! }); if (c.sort[k] !== 3) ev.push({ k: c.sort[k] === NATURE[line] ? "bien-classe" : "mal-classe", s: m.seat, t: line, n: NATURE[line]!, to: [m.seat] }); }
      me.right += good; me.trust = clamp(me.trust + good * s.r.good - bad * s.r.bad, 0, 99); ev.push({ k: "confiance", s: m.seat, n: me.trust, to: [m.seat] });
      if (me.trust <= 0) { me.out = true; ev.push({ k: "salle-vide", s: m.seat }); }
    }
    if (s.round >= s.rounds || s.desks.every((d) => d.out)) { s.over = true; return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!;
    return {
      round: s.round, rounds: s.rounds, goal: s.goal, trust: me?.trust ?? s.r.start, max: s.r.start + s.rounds * LINES * s.r.good, lines: s.over ? [] : [...s.program[s.round - 1]!], mics: s.mics[s.round - 1]!.map((t) => ({ topic: t.label, subject: t.subject })), closed: !!me?.out,
      past: (me?.past ?? []).map((p) => ({ ...p, nature: NATURE[p.line]! })), agents: s.desks.map((d) => ({ trust: d.trust, out: d.out })),
    };
  },
};
function end(s: PresseState): Outcome {
  const won = s.desks.map((d) => !d.out && d.trust >= s.goal), pts = s.desks.map((d) => d.right * s.r.word + (d.out ? 0 : d.trust)), ranks = ranked(pts), top = s.r.start + s.rounds * LINES * s.r.good;
  return { won: won.some(Boolean), reason: won.some(Boolean) ? "ville-confiante" : "ville-mefiante", results: s.desks.map((d, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score: pts[i]!, stars: (won[i] ? clamp(1 + Number(d.trust >= (s.goal + top) / 2) + Number(d.trust >= top - 3), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
