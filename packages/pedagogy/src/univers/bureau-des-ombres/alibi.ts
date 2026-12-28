/**
 * L'Alibi parfait (enquête). Cinq personnes, trois heures chacune, une seule journée impossible.
 *
 * Chaque suspect dit où il était à trois moments. La première ligne est publique, les autres
 * sont scellées : une bonne réponse en ouvre une, pour soi seul. La carte donne les minutes de
 * marche entre les lieux. Un trajet plus court que la marche est un mensonge. On accuse un
 * trajet, une seule fois.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { LINES, PLACES, ROSTER, walk } from "./affaire";

export const AlibiRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(12).default(7), people: z.int().min(3).max(6).default(5), shortPeople: z.int().min(3).max(6).default(4),
  line: z.int().min(0).max(20).default(3), solved: z.int().min(0).max(100).default(40), early: z.int().min(0).max(20).default(5),
});
type R = z.infer<typeof AlibiRules>;
/** Une ligne de déposition : le lieu, et l'heure lue sur l'horloge de ce lieu, en minutes depuis minuit. */
export type Line = { at: number; time: number };
type Desk = { open: string[]; closed: number | null; said: { who: number; leg: number } | null };
export type AlibiState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; people: number[]; lines: Line[][]; liar: { who: number; leg: number }; clock: { at: number; late: number } | null; topics: Topic[]; desks: Desk[]; over: boolean };
export type AlibiChoice = { open: number; line: number } | { accuse: number; leg: number };
export type AlibiView = { round: number; rounds: number; last: boolean; people: { who: number; topic: string; subject: string; lines: (Line | null)[] }[]; clock: { at: number; late: number } | null; closed: boolean; said: { who: number; leg: number } | null; agents: { open: number; closed: boolean }[]; liar: { who: number; leg: number } | null };
const key = (p: number, l: number) => `${p}.${l}`;

/** Une journée possible : chaque trajet laisse au moins cinq minutes de plus que la marche. */
function day(r: Rng, lie: number | null): Line[] {
  for (;;) {
    const at = r.shuffle([...PLACES.keys()]).slice(0, LINES), out: Line[] = [{ at: at[0]!, time: 16 * 60 + 5 * r.int(0, 11) }];
    for (let k = 1; k < LINES; k++) { const w = walk(at[k - 1]!, at[k]!); out.push({ at: at[k]!, time: out[k - 1]!.time + (lie === k - 1 ? Math.max(5, w - 5 * r.int(2, 3)) : w + 5 * r.int(1, 4)) }); }
    if (lie === null || walk(at[lie]!, at[lie + 1]!) >= 20) return out;
  }
}

export const alibi: Engine<AlibiState, AlibiChoice, AlibiView, R> = {
  rules: AlibiRules, variants: ["classique", "horloge"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortPeople : o.rules.people, liar = { who: r.int(0, n - 1), leg: r.int(0, LINES - 2) }, lines = Array.from({ length: n }, (_, i) => day(r, i === liar.who ? liar.leg : null));
    // « horloge » : une horloge de la ville avance ; ce qu'on y lit est donc en avance d'autant
    const clock = o.variant === "horloge" ? { at: lines[liar.who]![liar.leg]!.at, late: 10 } : null;
    if (clock) for (const d of lines) for (const l of d) if (l.at === clock.at) l.time += clock.late;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, people: r.shuffle(Array.from({ length: ROSTER }, (_, i) => i)).slice(0, n), lines, liar, clock, topics: drawTopics(o.topics, n, r), desks: o.seats.map(() => ({ open: [], closed: null, said: null })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.desks[i]!.closed === null,
  check(s, i, raw) {
    if (field(raw, "accuse") !== undefined || s.round >= s.rounds) return { accuse: asIndex(field(raw, "accuse"), s.people.length), leg: asIndex(field(raw, "leg"), LINES - 1) };
    const open = asIndex(field(raw, "open"), s.people.length), line = asIndex(field(raw, "line"), LINES);
    if (line === 0 || s.desks[i]!.open.includes(key(open, line))) throw new RuleError("deja-ouvert");
    return { open, line };
  },
  demand: (s, _i, c) => ("open" in c ? { topic: s.topics[c.open]!.id, difficulty: s.base } : null),
  bot(s, i, r) {
    const me = s.desks[i]!, know = (p: number, l: number) => l === 0 || me.open.includes(key(p, l));
    const seen = s.people.flatMap((_, p) => [0, 1].filter((g) => know(p, g) && know(p, g + 1)).map((g) => ({ p, g }))), bad = seen.find(({ p, g }) => p === s.liar.who && g === s.liar.leg);
    if (bad) return { accuse: bad.p, leg: bad.g };
    if (s.round >= s.rounds) { const rest = s.people.flatMap((_, p) => [0, 1].map((g) => ({ p, g }))).filter((x) => !seen.some((y) => y.p === x.p && y.g === x.g)), x = r.pick(rest.length ? rest : seen); return { accuse: x.p, leg: x.g }; }
    const shut = s.people.flatMap((_, p) => [1, 2].filter((l) => !know(p, l)).map((l) => ({ open: p, line: l })));
    if (!shut.length) return { accuse: s.liar.who, leg: s.liar.leg };
    return r.pick(shut.filter((x) => know(x.open, x.line - 1)));
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.desks[m.seat]!, c = m.choice;
      if (!c) continue;
      if ("accuse" in c) { me.closed = s.round; me.said = { who: c.accuse, leg: c.leg }; ev.push({ k: "accuse", s: m.seat }); continue; }
      if (!hit(m)) { ev.push({ k: "scelle-tient", s: m.seat, t: c.open, to: [m.seat] }); continue; }
      me.open.push(key(c.open, c.line)); ev.push({ k: "scelle-ouvert", s: m.seat, t: c.open, n: c.line, to: [m.seat] });
    }
    if (s.round >= s.rounds || s.desks.every((d) => d.closed !== null)) { s.over = true; ev.push({ k: "menteur", t: s.liar.who, n: s.liar.leg }); return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!;
    return {
      round: s.round, rounds: s.rounds, last: s.round >= s.rounds, people: s.people.map((who, p) => ({ who, topic: s.topics[p]!.label, subject: s.topics[p]!.subject, lines: s.lines[p]!.map((l, k) => (k === 0 || s.over || me?.open.includes(key(p, k)) ? { ...l } : null)) })),
      clock: s.clock && { ...s.clock }, closed: me ? me.closed !== null : false, said: me?.said ? { ...me.said } : null, agents: s.desks.map((d) => ({ open: d.open.length, closed: d.closed !== null })), liar: s.over ? { ...s.liar } : null,
    };
  },
};

function end(s: AlibiState): Outcome {
  const ok = s.desks.map((d) => d.said?.who === s.liar.who && d.said.leg === s.liar.leg), pts = s.desks.map((d, i) => d.open.length * s.r.line + (ok[i] ? s.r.solved + (s.rounds - d.closed!) * s.r.early : 0)), ranks = ranked(pts);
  return { won: ok.some(Boolean), reason: ok.some(Boolean) ? "alibi-casse" : "alibi-tient", results: s.desks.map((d, i) => ({ seat: i, won: ok[i]!, rank: ranks[i]!, score: pts[i]!, stars: (ok[i] ? clamp(1 + Number(d.closed! < s.rounds) + Number(d.closed! < s.rounds - 2), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
