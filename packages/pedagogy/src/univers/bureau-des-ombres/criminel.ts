/**
 * Le Criminel caché (rôles). L'un des enquêteurs brouille l'enquête de l'intérieur.
 *
 * Chacun suit une piste ; une bonne réponse épingle une fiche au tableau, signée. Les fiches
 * des enquêteurs sont vraies. Celles du criminel disent ce qu'il veut, vrai ou faux. Deux
 * fiches qui se contredisent ont donc un menteur derrière elles. À mi-chemin, un conseil fait
 * vérifier la fiche la plus douteuse de quelqu'un ; à la fin, on désigne le criminel.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { TRAITS, VALUES, secretCamp } from "./affaire";
import { doubtful, grounds, recall, suspects, weigh } from "./soupcon";

export const CriminelRules = z.object({
  rounds: z.int().min(4).max(12).default(7), shortRounds: z.int().min(4).max(9).default(5),
  card: z.int().min(0).max(20).default(3), vote: z.int().min(0).max(60).default(15), solved: z.int().min(0).max(100).default(25), smoke: z.int().min(0).max(30).default(6),
});
type R = z.infer<typeof CriminelRules>;
export type Card = { round: number; by: number; t: number; v: number; /** Vérifiée au conseil. */ checked: boolean | null };
export type CriminelState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; phase: "enquete" | "conseil" | "verdict"; liar: number; truth: number[]; topics: Topic[]; cards: Card[]; points: number[]; right: number[]; lies: number; votes: (number | null)[] | null; bots: boolean[] };
export type CriminelChoice = { piste: number; v?: number } | { vote: number } | { pass: true };
export type CriminelView = {
  round: number; rounds: number; phase: "enquete" | "conseil" | "verdict"; mine: "enqueteur" | "criminel" | null; pistes: { topic: string; subject: string }[];
  cards: Card[]; /** Ce que le criminel sait déjà : les vrais détails. */ truth: number[] | null; agents: { points: number; vote: number | null }[]; liar: number | null;
};
/** Part des anciennes fiches des autres que retient un guerrier, face à un élève ou à un autre guerrier : mentir peu et bien doit pouvoir passer. */
const KEEP = { pupil: 0.15, bot: 0.7 };
const council = (s: CriminelState) => Math.ceil(s.rounds / 2);

export const criminel: Engine<CriminelState, CriminelChoice, CriminelView, R> = {
  rules: CriminelRules, variants: ["classique", "muet"], seats: { min: 4, max: 12, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length;
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, phase: "enquete", liar: r.int(0, n - 1), truth: TRAITS.map(() => r.int(0, VALUES - 1)), topics: drawTopics(o.topics, TRAITS.length, r), cards: [], points: o.seats.map(() => 0), right: o.seats.map(() => 0), lies: 0, votes: null, bots: o.seats.map((x) => x.bot) };
  },
  clock: (s) => ({ round: Math.min(s.round, s.rounds), rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    if (s.phase !== "enquete") {
      if (field(raw, "pass") === true) return { pass: true };
      const vote = asIndex(field(raw, "vote"), s.points.length);
      if (vote === i) throw new RuleError("soi-meme");
      return { vote };
    }
    const piste = asIndex(field(raw, "piste"), TRAITS.length);
    // un enquêteur ne choisit pas ce que dit sa fiche ; un choix de sa part est simplement ignoré
    return i === s.liar ? { piste, v: asIndex(field(raw, "v"), VALUES) } : { piste };
  },
  demand: (s, _i, c) => ("piste" in c ? { topic: s.topics[c.piste]!.id, difficulty: s.base } : null),
  bot(s, i, r) {
    const n = s.points.length, others = Array.from({ length: n }, (_, k) => k).filter((k) => k !== i);
    if (s.phase === "enquete") {
      const on = TRAITS.map((_, t) => s.cards.filter((c) => c.t === t && c.by !== i)), dark = TRAITS.map((_, t) => t).filter((t) => !on[t]!.length), split = TRAITS.map((_, t) => t).filter((t) => new Set(s.cards.filter((c) => c.t === t).map((c) => c.v)).size > 1);
      // un enquêteur éclaire ce qu'on ignore, et va recouper ce qui se contredit
      if (i !== s.liar) return { piste: split.length && r.next() < 0.3 ? r.pick(split) : dark.length && r.next() < 0.6 ? r.pick(dark) : r.int(0, TRAITS.length - 1) };
      // le criminel brouille ce que personne n'a encore recoupé, et confirme le reste pour endormir
      const lies = s.cards.filter((c) => c.by === i && c.v !== s.truth[c.t]).length, due = lies * 3 < s.round, risky = TRAITS.map((_, t) => t).filter((t) => on[t]!.length === 1 && on[t]![0]!.checked === null), fog = dark.length ? dark : risky, lie = fog.length > 0 && r.next() < (due ? 0.85 : 0.3), piste = lie ? r.pick(fog) : r.int(0, TRAITS.length - 1), said = s.cards.find((c) => c.by === i && c.t === piste);
      return { piste, v: said ? said.v : lie ? (s.truth[piste]! + r.int(1, VALUES - 1)) % VALUES : s.truth[piste]! };
    }
    if (i === s.liar) {
      // il détourne les regards vers qui le contredit
      const against = s.cards.filter((c) => c.by !== i && s.cards.some((d) => d.by === i && d.t === c.t && d.v !== c.v)).map((c) => c.by); return { vote: r.pick(against.length ? against : others) };
    }
    const list = suspects(recall(s, i, s.bots[s.liar] ? KEEP.bot : KEEP.pupil, r), n, i), top = Math.max(...list.map((a) => a.w)), sum = list.reduce((a, b) => a + b.w, 0);
    // au conseil, on ne vise personne sans raison
    if (s.phase === "conseil" && top / sum < 1.3 / list.length) return { pass: true };
    return { vote: weigh(list, 1.8, r) };
  },
  camp: (s, i) => secretCamp(s.bots, s.liar, i),
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], n = s.points.length;
    if (s.phase === "enquete") {
      for (const m of moves) {
        const c = m.choice;
        if (!c || !("piste" in c)) continue;
        if (!hit(m)) { ev.push({ k: "bredouille", s: m.seat, t: c.piste }); continue; }
        const v = m.seat === s.liar ? c.v! : s.truth[c.piste]!;
        s.right[m.seat]!++; s.points[m.seat]! += m.seat === s.liar && v !== s.truth[c.piste] ? s.r.smoke : s.r.card; if (v !== s.truth[c.piste]) s.lies++;
        s.cards.push({ round: s.round, by: m.seat, t: c.piste, v, checked: null }); ev.push({ k: "fiche", s: m.seat, t: c.piste, n: v });
      }
      if (s.round === council(s)) { s.phase = "conseil"; ev.push({ k: "conseil" }); } else if (s.round >= s.rounds) { s.phase = "verdict"; ev.push({ k: "verdict" }); } else s.round++;
      return { state: s, events: ev, outcome: null };
    }
    const votes = Array.from({ length: n }, (_, i) => { const c = moves.find((m) => m.seat === i)?.choice; return c && "vote" in c ? c.vote : null; }), count = Array.from({ length: n }, (_, i) => votes.filter((v) => v === i).length), top = Math.max(...count), heads = count.flatMap((c, i) => (c === top && top > 0 ? [i] : []));
    // au conseil, « muet » ne dit pas qui a visé qui
    if (s.variant !== "muet" || s.phase === "verdict") votes.forEach((v, i) => { if (v !== null) ev.push({ k: "voix", s: i, o: v, ...grounds(s.cards, n, i, v) }); });
    if (s.phase === "conseil") {
      const on = heads.length ? r.pick(heads) : null, card = on === null ? null : doubtful(s.cards, on);
      if (card) { card.checked = card.v === s.truth[card.t]; ev.push({ k: card.checked ? "fiche-vraie" : "fiche-fausse", s: card.by, t: card.t, n: card.v }); } else ev.push({ k: "conseil-vide" });
      s.phase = "enquete"; s.round++;
      return { state: s, events: ev, outcome: null };
    }
    s.votes = votes;
    // il faut plus de voix que n'importe qui d'autre : une égalité laisse filer le criminel
    const caught = heads.length === 1 && heads[0] === s.liar;
    votes.forEach((v, i) => { if (v === s.liar && i !== s.liar) s.points[i]! += s.r.vote; });
    s.points = s.points.map((p, i) => p + ((i === s.liar) !== caught ? s.r.solved : 0));
    ev.push({ k: caught ? "demasque" : "file", s: s.liar });
    const ranks = ranked(s.points), rate = (i: number) => s.right[i]! / s.rounds;
    return { state: s, events: ev, outcome: { won: true, reason: caught ? "criminel-pris" : "criminel-libre", results: s.points.map((p, i) => { const won = (i === s.liar) !== caught; return { seat: i, won, rank: ranks[i]!, score: p, stars: (won ? clamp(1 + Number(i === s.liar ? s.lies >= 2 : votes[i] === s.liar && rate(i) >= 0.5) + Number(rate(i) >= 0.7), 1, 3) : 0) as 0 | 1 | 2 | 3 }; }) } satisfies Outcome };
  },
  view(s, seat) {
    const over = s.votes !== null, boss = seat !== null && seat === s.liar;
    return {
      round: Math.min(s.round, s.rounds), rounds: s.rounds, phase: s.phase, mine: seat === null ? null : boss ? "criminel" : "enqueteur", pistes: s.topics.map((t) => ({ topic: t.label, subject: t.subject })),
      cards: clone(s.cards), truth: boss || over ? [...s.truth] : null, agents: s.points.map((_, i) => ({ points: over || i === seat ? s.points[i]! : s.cards.filter((c) => c.by === i).length, vote: over ? s.votes![i]! : null })), liar: over ? s.liar : null,
    };
  },
};
