/**
 * La Guerre des détectives (enquête, ligue). Deux agences, une seule affaire, une seule médaille.
 *
 * Chaque agence a son propre tableau : ce qu'un détective trouve sert à toute son équipe. On suit
 * une PISTE, on met l'autre agence sur ÉCOUTE pour lui prendre un indice, ou on tente une
 * ARRESTATION. Bien vu, l'affaire est à vous. Mal vu, l'agence perd un de ses deux mandats ;
 * sans mandat, elle perd l'affaire. Une affaire bouclée, une autre s'ouvre : la première agence
 * à trois affaires gagne, ou celle qui en a le plus à la dernière manche.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { LOOT, TRAITS, left, lineup, same, trail, type Clue, type Suspect, leads, relaxed } from "./affaire";

export const GuerreRules = z.object({
  rounds: z.int().min(4).max(16).default(11), shortRounds: z.int().min(3).max(10).default(6), goal: z.int().min(1).max(5).default(3), shortGoal: z.int().min(1).max(4).default(2), suspects: z.int().min(8).max(12).default(12), shortSuspects: z.int().min(6).max(12).default(9),
  warrants: z.int().min(1).max(4).default(2), clue: z.int().min(0).max(20).default(4), tap: z.int().min(0).max(20).default(5), solved: z.int().min(0).max(100).default(30),
});
type R = z.infer<typeof GuerreRules>;
type Side = { won: number; seen: number[]; clues: Clue[]; warrants: number; wrong: number[] };
export type GuerreState = { r: R; variant: string; base: Difficulty; loot: number; round: number; rounds: number; goal: number; affair: number; pool: Topic[]; suspects: Suspect[]; size: number; culprit: number; trails: [Clue, Clue][]; topics: Topic[]; team: number[]; sides: [Side, Side]; points: number[]; right: number[]; bots: boolean[]; over: boolean };
export type GuerreChoice = { piste: number } | { tap: true } | { arrest: number };
export type GuerreView = {
  loot: number; round: number; rounds: number; last: boolean; goal: number; affair: number; suspects: Suspect[]; mine: 0 | 1 | null; pistes: { topic: string; subject: string; seen: number }[]; clues: Clue[];
  sides: { won: number; warrants: number; clues: number; wrong: number[] }[]; agents: { points: number }[]; culprit: number | null;
};
const fresh = (s: GuerreState, t: number) => s.sides[1 - t]!.clues.filter((c) => !s.sides[t]!.clues.some((d) => same(c, d)));

/** Une affaire neuve : d'autres suspects, d'autres pistes, des tableaux vides. */
function brief(size: number, pool: readonly Topic[], warrants: number, r: Rng) {
  const { suspects, culprit } = lineup(size, r), side = () => ({ seen: TRAITS.map(() => 0), clues: [] as Clue[], warrants, wrong: [] as number[] });
  return { loot: r.int(0, LOOT - 1), suspects, culprit, trails: TRAITS.map((_, t) => trail(t, suspects[culprit]!, r)), topics: drawTopics(pool, TRAITS.length, r), sides: [side(), side()] as const };
}

export const guerre: Engine<GuerreState, GuerreChoice, GuerreView, R> = {
  rules: GuerreRules, variants: ["classique", "fuites"], seats: { min: 2, max: 24, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), size = o.short ? o.rules.shortSuspects : o.rules.suspects, { sides, ...affair } = brief(size, o.topics, o.rules.warrants, r);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, goal: o.short ? o.rules.shortGoal : o.rules.goal, affair: 1, pool: o.topics, size, ...affair, team: o.seats.map((x) => x.team), sides: [{ won: 0, ...sides[0] }, { won: 0, ...sides[1] }], points: o.seats.map(() => 0), right: o.seats.map(() => 0), bots: o.seats.map((x) => x.bot), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const mine = s.sides[s.team[i]!]!;
    if (field(raw, "tap") === true) return { tap: true };
    if (field(raw, "arrest") !== undefined) {
      const arrest = asIndex(field(raw, "arrest"), s.suspects.length);
      if (mine.warrants <= 0) throw new RuleError("sans-mandat");
      if (mine.wrong.includes(arrest)) throw new RuleError("deja-relache");
      return { arrest };
    }
    const piste = asIndex(field(raw, "piste"), TRAITS.length);
    if (mine.seen[piste]! >= 2) throw new RuleError("piste-epuisee");
    return { piste };
  },
  demand: (s, i, c) => ("piste" in c ? { topic: s.topics[c.piste]!.id, difficulty: levelOf(s.base + s.sides[s.team[i]!]!.seen[c.piste]!) } : { topic: null, difficulty: "tap" in c ? s.base : levelOf(s.base + 1) }),
  bot(s, i, r) {
    if (relaxed(s.bots, s.team, i) && r.next() < 0.3) return { tap: true };
    const t = s.team[i]!, me = s.sides[t]!, ok = left(me.clues, s.suspects).filter((k) => !me.wrong.includes(k)), free = TRAITS.map((_, k) => k).filter((k) => me.seen[k]! < 2);
    if (me.warrants > 0 && ok.length && (ok.length === 1 || (s.round >= s.rounds && ok.length <= 3))) return { arrest: r.pick(ok) };
    if (!free.length || (fresh(s, t).length > 1 && r.next() < 0.25)) return { tap: true };
    return { piste: r.pick(free) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], caught = [0, 0], tried: Map<number, number>[] = [new Map(), new Map()];
    // les écoutes prennent ce que l'autre agence savait en arrivant, pas ce qu'elle apprend à l'instant
    const before = clone(s.sides);
    for (const m of moves) {
      const c = m.choice, t = s.team[m.seat]!, mine = s.sides[t]!, crew = s.team.flatMap((x, k) => (x === t ? [k] : []));
      if (!c) continue;
      if (!hit(m)) { ev.push({ k: "arrest" in c ? "mandat-refuse" : "piste-froide", s: m.seat, to: crew }); continue; }
      s.right[m.seat]!++;
      if ("arrest" in c) { tried[t]!.set(c.arrest, (tried[t]!.get(c.arrest) ?? 0) + m.strength); continue; }
      if ("tap" in c) {
        const news = before[1 - t]!.clues.filter((x) => !mine.clues.some((d) => same(x, d)));
        if (!news.length) { ev.push({ k: "ecoute-vide", s: m.seat, to: crew }); continue; }
        // « fuites » : l'écoute rapporte double, mais l'autre agence l'apprend
        for (const clue of r.shuffle(news).slice(0, s.variant === "fuites" ? 2 : 1)) { mine.clues.push(clue); mine.seen[clue.t] = Math.max(mine.seen[clue.t]!, clue.k === "est" ? 2 : 1); s.points[m.seat]! += s.r.tap; ev.push({ k: "ecoute", s: m.seat, t: clue.t, n: clue.v, x: clue.k, to: crew }); }
        if (s.variant === "fuites") ev.push({ k: "ecoute-sentie", t: 1 - t });
        continue;
      }
      if (mine.seen[c.piste]! >= 2) { ev.push({ k: "deja-su", s: m.seat, to: crew }); continue; }
      // un élève accompagné de guerriers va droit au but : sa piste dit tout du premier coup
      if (leads(s.bots, crew, m.seat)) mine.seen[c.piste] = 1;
      const clue = s.trails[c.piste]![mine.seen[c.piste]!]!; mine.seen[c.piste]!++; mine.clues.push(clue); s.points[m.seat]! += s.r.clue; ev.push({ k: "indice", s: m.seat, t: clue.t, n: clue.v, x: clue.k, to: crew });
    }
    for (const t of [0, 1]) {
      if (!tried[t]!.size) continue;
      // une seule arrestation par agence et par manche : la plus soutenue
      const top = Math.max(...tried[t]!.values()), on = r.pick([...tried[t]!].filter(([, x]) => x === top).map(([k]) => k)), mine = s.sides[t]!;
      if (on === s.culprit) { caught[t] = top; ev.push({ k: "arrete", t, n: s.suspects[on]!.who }); } else { mine.warrants--; mine.wrong.push(on); ev.push({ k: "relache", t, n: s.suspects[on]!.who }); }
    }
    // l'affaire est tranchée : par une arrestation, ou faute de mandats
    const done = [0, 1].map((t) => caught[t]! > 0 || (caught[1 - t] === 0 && s.sides[1 - t]!.warrants <= 0 && s.sides[t]!.warrants > 0)), dead = s.sides.every((x) => x.warrants <= 0);
    for (const t of [0, 1]) if (done[t]) { s.sides[t]!.won++; for (const [k, x] of s.team.entries()) if (x === t) s.points[k]! += s.r.solved; ev.push({ k: caught[t] ? "affaire-bouclee" : "affaire-par-defaut", t, n: s.sides[t]!.won }); }
    const closed = done.some(Boolean) || dead; if (closed) ev.push({ k: "coupable", n: s.suspects[s.culprit]!.who });
    if (s.sides.some((x) => x.won >= s.goal) || s.round >= s.rounds) { s.over = true; return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    if (closed) { const { sides, ...affair } = brief(s.size, s.pool, s.r.warrants, r); Object.assign(s, affair); s.affair++; s.sides = [{ won: s.sides[0].won, ...sides[0] }, { won: s.sides[1].won, ...sides[1] }]; ev.push({ k: "nouvelle-affaire", n: s.affair }); }
    return { state: s, events: ev, outcome: null };
  },
  shares: (s, a, b) => s.team[a] === s.team[b],
  view(s, seat) {
    const t = seat === null ? null : (s.team[seat]! as 0 | 1), mine = t === null ? null : s.sides[t];
    return {
      loot: s.loot, round: s.round, rounds: s.rounds, last: s.round >= s.rounds, goal: s.goal, affair: s.affair, suspects: clone(s.suspects), mine: t, pistes: s.topics.map((x, i) => ({ topic: x.label, subject: x.subject, seen: mine?.seen[i] ?? 0 })), clues: clone(mine?.clues ?? []),
      sides: s.sides.map((x) => ({ won: x.won, warrants: x.warrants, clues: x.clues.length, wrong: [...x.wrong] })), agents: s.points.map((points, i) => ({ points: s.over || t === null || s.team[i] === t ? points : 0 })), culprit: s.over ? s.culprit : null,
    };
  },
};

function end(s: GuerreState): Outcome {
  const [a, b] = s.sides, open = (x: Side) => left(x.clues, s.suspects).filter((k) => !x.wrong.includes(k)).length;
  // à égalité d'affaires : le tableau le plus avancé, puis les réponses justes, en moyenne par détective
  const sharp = (t: number) => { const xs = s.right.filter((_, i) => s.team[i] === t); return Math.round((100 * xs.reduce((n, x) => n + x, 0)) / Math.max(1, xs.length)); };
  const lead = a.won - b.won || open(b) - open(a) || sharp(0) - sharp(1), win = lead === 0 ? null : lead > 0 ? 0 : 1, ranks = ranked(s.points);
  return { won: win !== null, reason: win === null ? "egalite" : a.won === b.won ? "meilleur-dossier" : `agence-${win}`, results: s.points.map((p, i) => { const won = s.team[i] === win, rate = s.right[i]! / s.round; return { seat: i, won, rank: ranks[i]!, score: p, stars: (won ? clamp(1 + Number(rate >= 0.6) + Number(rate >= 0.85), 1, 3) : win === null ? 1 : 0) as 0 | 1 | 2 | 3 }; }) };
}
