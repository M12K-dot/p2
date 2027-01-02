/**
 * La Fausse sortie (déduction, chacun pour soi). Une seule porte mène dehors.
 *
 * Des portes rangées par couloirs de trois. La vraie a les quatre signes : un courant d'air, des
 * traces de pas, une serrure usée, une lueur dessous. Les fausses en ont, mais pas tous. Une
 * bonne réponse VÉRIFIE un signe sur tout un couloir, pour soi seul. Quand on croit savoir, on
 * SORT : une fausse porte ramène au couloir, coûte une manche, et tout le monde la voit barrée.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, ranked, type Engine, type Ev, type Topic } from "../moteur";
import { agents, bilan, lieu, rate, type Agent, type Lieu } from "./commun";

export const SortieRules = z.object({ rounds: z.int().min(4).max(14).default(10), shortRounds: z.int().min(3).max(10).default(8), out: z.int().default(30), early: z.int().default(5), look: z.int().default(3), wrong: z.int().default(4) });
type R = z.infer<typeof SortieRules>;
export const SIGNES = 4;
type Seeker = Agent & { /** Signes vérifiés : couloir * 4 + signe. */ seen: number[]; out: number | null; back: boolean; wrong: number };
export type SortieState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; wings: number; signs: boolean[][]; real: number; topics: Topic[]; barred: number[]; agents: Seeker[]; over: boolean };
export type SortieChoice = { verifier: number; signe: number } | { sortir: number };
export type SortieView = { round: number; rounds: number; wings: number; topics: Lieu[]; barred: number[]; /** Signes connus de ce siège, par porte ; null : pas vérifié. */ doors: { signs: (boolean | null)[]; real: boolean | null }[]; seen: number[]; out: number | null; back: boolean; agents: { out: number | null; back: boolean; looks: number }[] };
const knows = (a: Seeker, door: number, sign: number) => a.seen.includes(Math.floor(door / 3) * SIGNES + sign);
const left = (s: SortieState, a: Seeker) => s.signs.map((_, d) => d).filter((d) => !s.barred.includes(d) && [0, 1, 2, 3].every((k) => !knows(a, d, k) || s.signs[d]![k]));

export const sortie: Engine<SortieState, SortieChoice, SortieView, R> = {
  rules: SortieRules, variants: ["deux-couloirs", "trois-couloirs"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), wings = o.variant === "trois-couloirs" ? 3 : 2, n = wings * 3, real = r.int(0, n - 1);
    // chaque fausse porte manque d'un ou deux signes ; aucun signe ne suffit à lui seul
    const signs = Array.from({ length: n }, (_, d) => { const off = d === real ? [] : r.shuffle([0, 1, 2, 3]).slice(0, r.next() < 0.6 ? 1 : 2); return [0, 1, 2, 3].map((k) => !off.includes(k)); });
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: (o.short ? o.rules.shortRounds : o.rules.rounds) + (wings === 3 ? (o.short ? 4 : 3) : 0), wings, signs, real, topics: drawTopics(o.topics, SIGNES + 1, r), barred: [], over: false, agents: agents(o.seats).map((a) => ({ ...a, seen: [], out: null, back: false, wrong: 0 })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.agents[i]!.out === null && !s.agents[i]!.back,
  camp: () => null,
  check(s, i, raw) {
    if (field(raw, "sortir") !== undefined) { const d = asIndex(field(raw, "sortir"), s.signs.length); if (s.barred.includes(d)) throw new RuleError("porte-barree"); return { sortir: d }; }
    const verifier = asIndex(field(raw, "verifier"), s.wings), signe = asIndex(field(raw, "signe"), SIGNES); if (s.agents[i]!.seen.includes(verifier * SIGNES + signe)) throw new RuleError("deja-vu");
    return { verifier, signe };
  },
  demand: (s, _i, c) => ("sortir" in c ? { topic: s.topics[SIGNES]!.id, difficulty: levelOf(s.base + 1) } : { topic: s.topics[c.signe]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const a = s.agents[i]!, open = left(s, a), rush = s.rounds - s.round < 2;
    if (open.length === 1 || (open.length === 2 && (rush || r.next() < 0.2)) || (rush && open.length <= 4)) return { sortir: r.pick(open) };
    // un signe d'un couloir où il reste plusieurs portes possibles
    const asks = Array.from({ length: s.wings * SIGNES }, (_, k) => k).filter((k) => !a.seen.includes(k)), worth = (k: number) => open.filter((d) => Math.floor(d / 3) === Math.floor(k / SIGNES)).length;
    const best = Math.max(...asks.map(worth)), k = r.pick(asks.filter((x) => worth(x) === best));
    return k === undefined ? { sortir: open[0]! } : { verifier: Math.floor(k / SIGNES), signe: k % SIGNES };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    s.agents.forEach((a) => { a.back = false; });
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue;
      if (!hit(m)) { ev.push(rate(m.seat, "sortir" in c ? c.sortir : c.verifier * 3)); continue; }
      a.right++;
      if ("verifier" in c) { a.seen.push(c.verifier * SIGNES + c.signe); a.given += s.r.look; ev.push({ k: "verifie", s: m.seat, t: c.verifier, n: c.signe, to: [m.seat] }, { k: "cherche", s: m.seat, t: c.verifier }); }
      else if (c.sortir === s.real) { a.out = s.round; a.given += s.r.out + s.r.early * (s.rounds - s.round); ev.push({ k: "dehors", s: m.seat }, { k: "vraie", s: m.seat, t: c.sortir, to: [m.seat] }); }
      else { a.back = true; a.wrong++; a.given = Math.max(0, a.given - s.r.wrong); if (!s.barred.includes(c.sortir)) s.barred.push(c.sortir); ev.push({ k: "fausse", s: m.seat, t: c.sortir }); }
    }
    if (s.round >= s.rounds || s.agents.every((a) => a.out !== null)) {
      s.over = true; const pts = s.agents.map((a) => a.given), ranks = ranked(pts);
      return { state: s, events: [...ev, { k: "revele", t: s.real }], outcome: bilan({ reason: "aube-dehors", scores: pts, won: (i) => s.agents[i]!.out !== null, more: (i) => Number(s.agents[i]!.wrong === 0) + Number(ranks[i] === 1 || s.agents[i]!.out! <= s.rounds - 3), close: (i) => left(s, s.agents[i]!).length <= 2 }) };
    }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const a = seat === null ? null : s.agents[seat]!;
    return {
      round: s.round, rounds: s.rounds, wings: s.wings, topics: s.topics.map(lieu), barred: [...s.barred], seen: [...(a?.seen ?? [])], out: a?.out ?? null, back: a?.back ?? false, agents: s.agents.map((x) => ({ out: x.out, back: x.back, looks: x.seen.length })),
      doors: s.signs.map((g, d) => ({ signs: g.map((x, k) => (s.over || (a && (a.out !== null || knows(a, d, k))) ? x : null)), real: s.over || (a !== null && a.out !== null) ? d === s.real : s.barred.includes(d) ? false : null })),
    };
  },
};
