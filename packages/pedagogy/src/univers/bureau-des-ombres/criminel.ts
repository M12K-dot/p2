/**
 * Le Criminel caché (rôles). L'un des enquêteurs brouille l'enquête de l'intérieur.
 *
 * Chacun suit une piste ; une bonne réponse épingle une fiche au tableau, signée. Les fiches
 * des enquêteurs sont vraies. Celles du criminel disent ce qu'il veut, vrai ou faux. Deux
 * fiches qui se contredisent ont donc un menteur derrière elles. À mi-chemin, un conseil fait
 * vérifier la dernière fiche de quelqu'un ; à la fin, on désigne le criminel.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { TRAITS, VALUES, secretCamp } from "./affaire";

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
      const seen = TRAITS.map((_, t) => s.cards.filter((c) => c.t === t)), dark = TRAITS.map((_, t) => t).filter((t) => !seen[t]!.length), piste = dark.length && r.next() < 0.7 ? r.pick(dark) : r.int(0, TRAITS.length - 1);
      if (i !== s.liar) return { piste };
      const calm = s.round === council(s) || r.next() < 0.35;
      return { piste, v: calm ? s.truth[piste]! : (s.truth[piste]! + r.int(1, VALUES - 1)) % VALUES };
    }
    if (i === s.liar) return r.next() < 0.4 ? { pass: true } : { vote: r.pick(others) };
    // face à un élève, les guerriers hésitent, et chaque fausse fiche épinglée les trouble davantage : bien répondre protège le criminel
    if (!s.bots[s.liar] && r.next() < 0.2 + 0.14 * Math.min(4, s.lies)) return { vote: r.pick(others) };
    // ce qu'un enquêteur peut établir seul : sa fiche est vraie, une fiche vérifiée fausse a un auteur
    const caught = s.cards.find((c) => c.checked === false); if (caught && caught.by !== i) return { vote: caught.by };
    const mine = s.cards.filter((c) => c.by === i || c.checked === true), against = s.cards.find((c) => c.by !== i && mine.some((m) => m.t === c.t && m.v !== c.v)); if (against) return { vote: against.by };
    const clash = s.cards.filter((c) => s.cards.some((d) => d.t === c.t && d.v !== c.v)).map((c) => c.by).filter((k) => k !== i);
    if (clash.length) return { vote: r.pick(clash) };
    // sans contradiction, on soupçonne qui a le moins apporté au tableau
    if (s.phase !== "verdict") return { pass: true };
    const given = others.map((k) => s.cards.filter((c) => c.by === k).length), few = Math.min(...given);
    return { vote: r.pick(others.filter((_, k) => given[k] === few)) };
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
    if (s.variant !== "muet" || s.phase === "verdict") votes.forEach((v, i) => { if (v !== null) ev.push({ k: "voix", s: i, o: v }); });
    if (s.phase === "conseil") {
      const on = heads.length ? r.pick(heads) : null, card = on === null ? null : s.cards.filter((c) => c.by === on && c.checked === null).at(-1) ?? null;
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
