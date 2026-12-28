/**
 * La Liste des suspects (enquête). Un seul est coupable : on raye les autres.
 *
 * Six pistes, une par détail du signalement, plus un voisin qui en sait long sur l'un d'eux.
 * Une piste suivie une fois dit ce que le coupable n'a PAS ; suivie deux fois, ce qu'il a.
 * Personne ne dit si une rature est bonne : la liste se juge quand on la rend. La rendre tôt
 * rapporte plus, la rendre fausse perd l'affaire.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { LOOT, TRAITS, left, lineup, trail, type Clue, type Suspect } from "./affaire";

export const ListeRules = z.object({
  rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(10).default(7), suspects: z.int().min(8).max(12).default(12), shortSuspects: z.int().min(6).max(12).default(9),
  strike: z.int().min(1).max(10).default(3), early: z.int().min(0).max(20).default(6), solved: z.int().min(0).max(100).default(30),
});
type R = z.infer<typeof ListeRules>;
type Desk = { seen: number[]; clues: Clue[]; struck: number[]; closed: number | null; right: number };
export type ListeState = { r: R; variant: string; base: Difficulty; loot: number; round: number; rounds: number; suspects: Suspect[]; culprit: number; trails: [Clue, Clue][]; topics: Topic[]; desks: Desk[]; over: boolean };
export type ListeChoice = { open: number; strike: number[] } | { close: true; strike: number[] };
export type ListeView = {
  loot: number; round: number; rounds: number; last: boolean; suspects: Suspect[]; pistes: { topic: string; subject: string; seen: number }[];
  clues: Clue[]; struck: number[]; closed: boolean; agents: { closed: boolean; struck: number }[]; culprit: number | null;
};
const strikes = (s: ListeState, raw: unknown): number[] => {
  const x = field(raw, "strike");
  if (!Array.isArray(x) || x.length > s.suspects.length) throw new RuleError("invalide");
  const out = [...new Set(x.map((v) => asIndex(v, s.suspects.length)))].sort((a, b) => a - b);
  if (out.length >= s.suspects.length) throw new RuleError("tous-rayes");
  return out;
};

export const liste: Engine<ListeState, ListeChoice, ListeView, R> = {
  rules: ListeRules, variants: ["classique", "archives"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortSuspects : o.rules.suspects, { suspects, culprit } = lineup(n, r), rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    const trails = TRAITS.map((_, t) => trail(t, suspects[culprit]!, r));
    // « archives » : le Bureau a déjà rayé à tort ou à raison, et un indice sûr est au dossier
    const known = o.variant === "archives" ? [trails[r.int(0, 4)]![0]] : [], struck = o.variant === "archives" ? r.shuffle(suspects.map((_, i) => i)).slice(0, 3).sort((a, b) => a - b) : [];
    return { r: o.rules, variant: o.variant, base: o.difficulty, loot: r.int(0, LOOT - 1), round: 1, rounds, suspects, culprit, trails, topics: drawTopics(o.topics, TRAITS.length, r), desks: o.seats.map(() => ({ seen: TRAITS.map((_, t) => (known.some((c) => c.t === t) ? 1 : 0)), clues: [...known], struck: [...struck], closed: null, right: 0 })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.desks[i]!.closed === null,
  check(s, i, raw) {
    const strike = strikes(s, raw);
    if (field(raw, "close") === true || s.round >= s.rounds) return { close: true, strike };
    const open = asIndex(field(raw, "open"), TRAITS.length);
    if (s.desks[i]!.seen[open]! >= 2) throw new RuleError("piste-epuisee");
    return { open, strike };
  },
  // une piste déjà suivie parle plus net, et se mérite davantage
  demand: (s, i, c) => ("open" in c ? { topic: s.topics[c.open]!.id, difficulty: levelOf(s.base + s.desks[i]!.seen[c.open]!) } : null),
  bot(s, i, r) {
    const me = s.desks[i]!, ok = left(me.clues, s.suspects), strike = s.suspects.map((_, k) => k).filter((k) => !ok.includes(k));
    if (ok.length === 1 || s.round >= s.rounds) { const keep = r.pick(ok); return { close: true, strike: s.suspects.map((_, k) => k).filter((k) => k !== keep) }; }
    return { open: r.pick(TRAITS.map((_, t) => t).filter((t) => me.seen[t]! < 2)), strike };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.desks[m.seat]!, c = m.choice;
      if (!c) continue;
      me.struck = c.strike;
      if ("close" in c) { me.closed = s.round; ev.push({ k: "liste-rendue", s: m.seat }); continue; }
      if (!hit(m)) { ev.push({ k: "piste-froide", s: m.seat, t: c.open, to: [m.seat] }); continue; }
      const clue = s.trails[c.open]![me.seen[c.open]!]!;
      me.seen[c.open]!++; me.right++; me.clues.push(clue); ev.push({ k: "indice", s: m.seat, t: clue.t, n: clue.v, x: clue.k, to: [m.seat] });
    }
    if (s.round >= s.rounds || s.desks.every((d) => d.closed !== null)) { s.over = true; ev.push({ k: "coupable", n: s.suspects[s.culprit]!.who }); return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!;
    return {
      loot: s.loot, round: s.round, rounds: s.rounds, last: s.round >= s.rounds, suspects: clone(s.suspects), pistes: s.topics.map((t, i) => ({ topic: t.label, subject: t.subject, seen: me?.seen[i] ?? 0 })),
      clues: clone(me?.clues ?? []), struck: [...(me?.struck ?? [])], closed: me ? me.closed !== null : false, agents: s.desks.map((d) => ({ closed: d.closed !== null, struck: d.struck.length })), culprit: s.over ? s.culprit : null,
    };
  },
};

function end(s: ListeState): Outcome {
  const n = s.suspects.length, solved = s.desks.map((d) => d.closed !== null && d.struck.length === n - 1 && !d.struck.includes(s.culprit));
  const pts = s.desks.map((d, i) => Math.max(0, d.struck.filter((k) => k !== s.culprit).length * s.r.strike - (d.struck.includes(s.culprit) ? 5 * s.r.strike : 0)) + (solved[i] ? s.r.solved + (s.rounds - d.closed!) * s.r.early : 0)), ranks = ranked(pts);
  return { won: solved.some(Boolean), reason: solved.some(Boolean) ? "liste-juste" : "liste-fausse", results: s.desks.map((d, i) => ({ seat: i, won: solved[i]!, rank: ranks[i]!, score: pts[i]!, stars: (solved[i] ? clamp(1 + Number(d.closed! < s.rounds) + Number(d.closed! < s.rounds - 1), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
