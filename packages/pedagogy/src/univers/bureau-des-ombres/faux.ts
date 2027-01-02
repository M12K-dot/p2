/**
 * Le Faux coupable (enquête). Le rapport accuse quelqu'un, et le rapport se trompe.
 *
 * Six étapes mènent à l'accusation ; cinq tiennent debout, une contient une erreur de
 * raisonnement. On EXAMINE une étape : une bonne réponse la fait relire par la cheffe, qui note en
 * marge si elle tient. Ou on DÉNONCE une étape en disant quel genre d'erreur elle contient. Se
 * tromper coûte de la crédibilité ; sans crédibilité, l'innocent reste accusé.
 *
 * Les phrases sont dans l'interface, sous des numéros. Lesquelles sont fausses n'est écrit qu'ici.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { FALLACIES, LOOT, PLACES, ROSTER, STEPS } from "./affaire";

/** Par étape, les six phrases possibles : null, elle tient ; sinon le genre d'erreur. 0 après donc à cause, 1 un cas donc tous, 2 à l'envers, 3 on dit que, 4 un nombre qui trompe. */
export const FLAWS: readonly (readonly (number | null)[])[] = [
  [null, 0, null, 4, 3, null], [2, null, 1, null, null, 3], [null, 3, 4, null, 1, null], [null, 2, null, 0, null, 4], [1, null, null, 2, null, 0], [null, 4, 3, null, 2, null],
];
export const FauxRules = z.object({
  rounds: z.int().min(5).max(20).default(14), shortRounds: z.int().min(4).max(14).default(10), reports: z.int().min(1).max(3).default(3), shortReports: z.int().min(1).max(3).default(2), trust: z.int().min(1).max(6).default(3),
  solved: z.int().min(0).max(100).default(20), early: z.int().min(0).max(20).default(4),
});
type R = z.infer<typeof FauxRules>;
type Report = { who: number; loot: number; place: number; lines: number[]; bad: number; kind: number };
type Desk = { at: number; trust: number; notes: (boolean | null)[]; tried: { step: number; kind: number; near: boolean }[]; done: number | null; out: boolean; right: number };
export type FauxState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; reports: Report[]; topics: Topic[]; desks: Desk[]; over: boolean };
export type FauxChoice = { examine: number } | { denounce: number; kind: number };
export type FauxView = {
  round: number; rounds: number; total: number; at: number; trust: number; max: number; notes: (boolean | null)[]; bare: boolean; tried: { step: number; kind: number; near: boolean }[]; closed: boolean; pistes: { topic: string; subject: string }[];
  /** Le rapport ouvert : `lines` donne le numéro de la phrase de chaque étape. */ report: { who: number; loot: number; place: number; lines: number[] };
  agents: { at: number; out: boolean }[]; truth: { who: number; loot: number; place: number; line: number; step: number; kind: number }[] | null;
};
const sheet = () => ({ notes: Array.from({ length: STEPS }, () => null as boolean | null), tried: [] as Desk["tried"] });

export const faux: Engine<FauxState, FauxChoice, FauxView, R> = {
  rules: FauxRules, variants: ["classique", "a-l-oeil"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortReports : o.rules.reports, who = r.shuffle(Array.from({ length: ROSTER }, (_, i) => i)), kinds = r.shuffle(Array.from({ length: FALLACIES }, (_, i) => i)), used = FLAWS.map(() => new Set<number>());
    const reports = Array.from({ length: n }, (_, i): Report => {
      // chaque rapport a un genre d'erreur différent, et aucune phrase ne revient dans la partie
      const kind = kinds[i % kinds.length]!, bad = r.pick(FLAWS.map((_, k) => k).filter((k) => FLAWS[k]!.includes(kind)));
      const lines = FLAWS.map((row, k) => { const x = r.pick(row.map((_, j) => j).filter((j) => (k === bad ? row[j] === kind : row[j] === null) && !used[k]!.has(j))); used[k]!.add(x); return x; });
      return { who: who[i]!, loot: r.int(0, LOOT - 1), place: r.int(0, PLACES.length - 1), lines, bad, kind };
    });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, reports, topics: drawTopics(o.topics, STEPS, r), desks: o.seats.map(() => ({ at: 0, trust: o.rules.trust + Number(o.variant === "a-l-oeil"), ...sheet(), done: null, out: false, right: 0 })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.desks[i]!.done === null && !s.desks[i]!.out,
  check(s, i, raw) {
    const me = s.desks[i]!;
    if (field(raw, "denounce") !== undefined) {
      const c = { denounce: asIndex(field(raw, "denounce"), STEPS), kind: asIndex(field(raw, "kind"), FALLACIES) };
      if (me.tried.some((t) => t.step === c.denounce && t.kind === c.kind)) throw new RuleError("deja-dit");
      return c;
    }
    const examine = asIndex(field(raw, "examine"), STEPS);
    if (s.variant === "a-l-oeil") throw new RuleError("invalide");
    if (me.notes[examine] !== null) throw new RuleError("deja-lue");
    return { examine };
  },
  demand: (s, _i, c) => ("examine" in c ? { topic: s.topics[c.examine]!.id, difficulty: s.base } : { topic: s.topics[c.denounce]!.id, difficulty: levelOf(s.base + 1) }),
  bot(s, i, r) {
    const me = s.desks[i]!, rep = s.reports[me.at]!, bad = me.notes.indexOf(false), near = me.tried.find((t) => t.near), blank = me.notes.map((x, k) => (x === null ? k : -1)).filter((k) => k >= 0);
    const accuse = (step: number) => { const left = Array.from({ length: FALLACIES }, (_, k) => k).filter((k) => !me.tried.some((t) => t.step === step && t.kind === k)); return { denounce: step, kind: left.includes(rep.kind) && r.next() < 0.7 ? rep.kind : r.pick(left) }; };
    if (near) return accuse(near.step); if (bad >= 0) return accuse(bad); if (blank.length === 1) return accuse(blank[0]!);
    // il lui arrive de repérer l'erreur à la lecture, comme à tout le monde
    if (s.variant === "a-l-oeil") return accuse(r.next() < 0.55 ? rep.bad : r.pick(blank.filter((k) => !me.tried.some((t) => t.step === k && !t.near)).length ? blank.filter((k) => !me.tried.some((t) => t.step === k && !t.near)) : [rep.bad]));
    return r.next() < 0.22 ? accuse(rep.bad) : { examine: r.pick(blank) };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.desks[m.seat]!, rep = s.reports[me.at]!, c = m.choice, to = [m.seat]; if (!c) continue;
      if (!hit(m)) { ev.push({ k: "examine" in c ? "marge-vide" : "pas-ecoute", s: m.seat, to }); continue; }
      me.right++;
      if ("examine" in c) { const ok = c.examine !== rep.bad; me.notes[c.examine] = ok; ev.push({ k: ok ? "etape-tient" : "etape-cloche", s: m.seat, t: c.examine, to }); continue; }
      if (c.denounce === rep.bad && c.kind === rep.kind) {
        ev.push({ k: "erreur-trouvee", s: m.seat, t: c.denounce, n: c.kind, to }, { k: "innocente", s: m.seat, n: rep.who });
        me.at++; Object.assign(me, sheet()); if (me.at >= s.reports.length) { me.done = s.round; ev.push({ k: "rapports-corriges", s: m.seat }); }
        continue;
      }
      const near = c.denounce === rep.bad; me.tried.push({ step: c.denounce, kind: c.kind, near }); if (near) me.notes[c.denounce] = false; else me.notes[c.denounce] = true;
      // la bonne étape avec le mauvais nom ne coûte rien : on est tout près
      if (near) { ev.push({ k: "presque", s: m.seat, t: c.denounce, n: c.kind, to }); continue; }
      me.trust--; ev.push({ k: "mal-vu", s: m.seat, t: c.denounce, n: me.trust, to }); if (me.trust <= 0) { me.out = true; ev.push({ k: "plus-credible", s: m.seat }); }
    }
    if (s.round >= s.rounds || s.desks.every((d) => d.done !== null || d.out)) { s.over = true; return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!, at = Math.min(me?.at ?? 0, s.reports.length - 1), { who, loot, place, lines } = s.reports[at]!;
    return {
      round: s.round, rounds: s.rounds, total: s.reports.length, at: me?.at ?? 0, trust: me?.trust ?? s.r.trust, max: s.r.trust + Number(s.variant === "a-l-oeil"), notes: [...(me?.notes ?? sheet().notes)], bare: s.variant === "a-l-oeil", tried: clone(me?.tried ?? []), closed: me ? me.done !== null || me.out : false, pistes: s.topics.map((t) => ({ topic: t.label, subject: t.subject })),
      report: { who, loot, place, lines: [...lines] }, agents: s.desks.map((d) => ({ at: d.at, out: d.out })), truth: s.over ? s.reports.map((x) => ({ who: x.who, loot: x.loot, place: x.place, line: x.lines[x.bad]!, step: x.bad, kind: x.kind })) : null,
    };
  },
};
function end(s: FauxState): Outcome {
  const won = s.desks.map((d) => d.done !== null), pts = s.desks.map((d) => d.at * s.r.solved + (d.done !== null ? (s.rounds - d.done) * s.r.early + d.trust * 3 : 0)), ranks = ranked(pts), full = s.r.trust + Number(s.variant === "a-l-oeil");
  return { won: won.some(Boolean), reason: won.some(Boolean) ? "innocent-libre" : "innocent-accuse", results: s.desks.map((d, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score: pts[i]!, stars: (won[i] ? clamp(1 + Number(d.trust >= full - 1) + Number(d.trust === full), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
