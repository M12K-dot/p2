/**
 * Le Cas impossible (enquête). Une affaire qui dure quatre semaines, un chapitre par semaine.
 *
 * Quatre personnes, et pour chacune un lieu, une heure, un objet : il faut retrouver tout le
 * tableau. Une bonne réponse OUVRE un indice, lu par toute la table ; aucun ne donne la réponse, ils
 * ne font que relier ou séparer. On PROPOSE ensuite un tableau complet, deux fois au plus. Chaque
 * semaine les indices deviennent moins directs ; chaque chapitre résolu laisse un sceau au casier.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { CHAPTERS, ROSTER } from "./affaire";

export const ImpossibleRules = z.object({
  spare: z.int().min(1).max(8).default(3), tries: z.int().min(1).max(4).default(2), clue: z.int().min(0).max(20).default(4), solved: z.int().min(0).max(100).default(50), early: z.int().min(0).max(20).default(6),
});
type R = z.infer<typeof ImpossibleRules>;
/**
 * `x`, `y` : [question, réponse], où la question 0 est la personne, puis lieu, heure, objet.
 * avec : même ligne du tableau. sans : pas la même. ou : x va avec l'un des deux. avant : x plus tôt que y.
 */
export type Link = { k: "avec" | "sans"; x: Pair; y: Pair } | { k: "ou"; x: Pair; y: Pair; z: Pair } | { k: "avant"; x: Pair; y: Pair };
export type Pair = [number, number];
type Desk = { tries: number; done: number | null; out: boolean; opened: number; tried: { grid: number[][]; good: number }[] };
export type ImpossibleState = { r: R; variant: string; base: Difficulty; season: number; chapter: number; round: number; rounds: number; who: number[]; options: number[][]; grid: number[][]; clues: Link[]; topics: Topic[]; open: boolean[]; by: (number | null)[]; desks: Desk[]; over: boolean };
export type ImpossibleChoice = { open: number } | { solve: number[][] };
export type ImpossibleView = {
  season: number; chapter: number; chapters: number; round: number; rounds: number; last: boolean; who: number[]; /** Lieux, heures, objets possibles, par leur numéro. */ options: number[][]; clues: { topic: string; subject: string; link: Link | null; by: number | null }[];
  tries: number; max: number; tried: { grid: number[][]; good: number }[]; closed: boolean; agents: { opened: number; closed: boolean; out: boolean }[]; grid: number[][] | null;
};
const PERMS = (n: number): number[][] => (n === 1 ? [[0]] : PERMS(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));
/** Tous les tableaux possibles. */
const grids = (n: number, cats: number): number[][][] => { const p = PERMS(n); return p.flatMap((a) => p.flatMap((b) => (cats === 2 ? [[a, b]] : p.map((c) => [a, b, c])))); };
/** Personne derrière une réponse. */
const rowOf = (g: readonly number[][], [q, v]: Pair) => (q === 0 ? v : g[q - 1]!.indexOf(v));
/** `g[c][p]` : la réponse de la personne p à la question c. Les heures sont rangées de la plus tôt à la plus tard. */
export const holds = (g: readonly number[][], l: Link): boolean => {
  const a = rowOf(g, l.x), b = rowOf(g, l.y);
  return l.k === "avec" ? a === b : l.k === "sans" ? a !== b : l.k === "ou" ? a === b || a === rowOf(g, l.z) : g[1]![a]! < g[1]![b]!;
};
/** Des indices vrais, sans redite, qui ne laissent qu'un tableau possible. */
function weave(grid: number[][], n: number, chapter: number, r: Rng): Link[] {
  const cats = grid.length, all = grids(n, cats), any = (not?: number): Pair => { const q = r.pick(Array.from({ length: cats + 1 }, (_, i) => i).filter((i) => i !== not)); return [q, r.int(0, n - 1)]; };
  for (;;) {
    let left = all; const out: Link[] = [];
    for (let guard = 0; left.length > 1 && guard < 400; guard++) {
      const x = any(), y = any(x[0]), row = rowOf(grid, x), kind = r.pick(chapter === 0 ? ["avec", "sans", "sans", "avant"] : chapter === 3 ? ["sans", "ou", "ou", "avant", "avant"] : ["avec", "sans", "ou", "avant"]) as Link["k"];
      let l: Link;
      if (kind === "avant") { if (x[0] === 2 || y[0] === 2) continue; l = { k: "avant", x, y }; }
      else if (kind === "ou") { const good: Pair = [y[0], y[0] === 0 ? row : grid[y[0] - 1]![row]!]; if (y[1] === good[1]) continue; const pair = r.shuffle([good, y]); l = { k: "ou", x, y: pair[0]!, z: pair[1]! }; }
      else if (kind === "avec") { if (x[0] === 0 || y[0] === 0) continue; l = { k: "avec", x, y: [y[0], grid[y[0] - 1]![row]!] }; } else l = { k: "sans", x, y };
      if (!holds(grid, l)) continue;
      const next = left.filter((g) => holds(g, l)); if (next.length > left.length * 0.86) continue; left = next; out.push(l);
    }
    if (left.length !== 1) continue;
    // on retire ce qui ne sert à rien
    for (let i = out.length - 1; i >= 0; i--) { const rest = out.filter((_, k) => k !== i); if (all.filter((g) => rest.every((l) => holds(g, l))).length === 1) out.splice(i, 1); }
    if (out.length <= (cats === 2 ? 7 : 10)) return r.shuffle(out);
  }
}
const same = (a: readonly number[][], b: readonly number[][]) => a.reduce((n, row, c) => n + row.filter((v, p) => v === b[c]![p]).length, 0);

export const impossible: Engine<ImpossibleState, ImpossibleChoice, ImpossibleView, R> & { trophy(s: ImpossibleState): string } = {
  rules: ImpossibleRules, variants: ["classique", "nuit-blanche"], seats: { min: 1, max: 6, fill: 1 }, teams: 0,
  setup(o) {
    const week = Math.max(0, o.week), season = Math.floor(week / CHAPTERS), chapter = week % CHAPTERS, r = new Rng(o.seed), n = o.short || chapter === 0 ? 3 : 4, cats = chapter === 1 && o.short ? 2 : 3;
    // les mêmes personnes toute la saison ; le tableau change à chaque partie
    const cast = new Rng(9_176 + season * 7_919).shuffle(Array.from({ length: ROSTER }, (_, i) => i)).slice(0, 4), who = cast.slice(0, n), options = Array.from({ length: cats }, () => r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, n).sort((a, b) => a - b)), grid = options.map(() => r.shuffle(Array.from({ length: n }, (_, i) => i)));
    const clues = weave(grid, n, chapter, r), people = o.seats.length, rounds = Math.max(4, Math.ceil((clues.length * 1.5) / people) + o.rules.spare - Number(o.variant === "nuit-blanche"));
    return { r: o.rules, variant: o.variant, base: o.difficulty, season, chapter, round: 1, rounds, who, options, grid, clues, topics: drawTopics(o.topics, clues.length, r), open: clues.map(() => false), by: clues.map(() => null), desks: o.seats.map(() => ({ tries: o.variant === "nuit-blanche" ? 1 : o.rules.tries, done: null, out: false, opened: 0, tried: [] })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.desks[i]!.done === null && !s.desks[i]!.out,
  check(s, _i, raw) {
    const x = field(raw, "solve"), n = s.who.length;
    if (x !== undefined || s.round >= s.rounds || s.open.every(Boolean)) {
      if (!Array.isArray(x) || x.length !== s.grid.length) throw new RuleError("invalide");
      return { solve: x.map((row: unknown) => { if (!Array.isArray(row) || row.length !== n) throw new RuleError("invalide"); const out = row.map((v) => asIndex(v, n)); if (new Set(out).size !== n) throw new RuleError("invalide"); return out; }) };
    }
    const open = asIndex(field(raw, "open"), s.clues.length); if (s.open[open]) throw new RuleError("deja-lue");
    return { open };
  },
  demand: (s, _i, c) => ("open" in c ? { topic: s.topics[c.open]!.id, difficulty: s.base } : null),
  bot(s, _i, r) {
    const shut = s.open.map((x, k) => (x ? -1 : k)).filter((k) => k >= 0);
    if (shut.length && s.round < s.rounds) return { open: r.pick(shut) };
    const known = s.clues.filter((_, k) => s.open[k]);
    return { solve: r.pick(grids(s.who.length, s.grid.length).filter((g) => known.every((l) => holds(g, l)))) };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], cells = s.grid.length * s.who.length;
    for (const m of moves) {
      const me = s.desks[m.seat]!, c = m.choice; if (!c) continue;
      if ("solve" in c) {
        const good = same(s.grid, c.solve); me.tried.push({ grid: c.solve, good });
        if (good === cells) { me.done = s.round; ev.push({ k: "tableau-juste", s: m.seat }); continue; }
        me.tries--; ev.push({ k: "tableau-faux", s: m.seat, n: good, t: cells, to: [m.seat] }); if (me.tries <= 0) { me.out = true; ev.push({ k: "plus-d-essai", s: m.seat }); }
        continue;
      }
      if (!hit(m)) { ev.push({ k: "indice-ferme", s: m.seat, to: [m.seat] }); continue; }
      me.opened++; if (s.open[c.open]) { ev.push({ k: "indice-deja", s: m.seat, to: [m.seat] }); continue; }
      s.open[c.open] = true; s.by[c.open] = m.seat; ev.push({ k: "indice-ouvert", s: m.seat, t: c.open });
    }
    if (s.round >= s.rounds || s.desks.every((d) => d.done !== null || d.out)) { s.over = true; ev.push({ k: "chapitre-clos", n: s.chapter + 1 }); return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!;
    return {
      season: s.season, chapter: s.chapter, chapters: CHAPTERS, round: s.round, rounds: s.rounds, last: s.round >= s.rounds || s.open.every(Boolean), who: [...s.who], options: clone(s.options), clues: s.clues.map((l, k) => ({ topic: s.topics[k]!.label, subject: s.topics[k]!.subject, link: s.open[k] || s.over ? clone(l) : null, by: s.by[k]! })),
      tries: me?.tries ?? s.r.tries, max: s.variant === "nuit-blanche" ? 1 : s.r.tries, tried: clone(me?.tried ?? []), closed: me ? me.done !== null || me.out : false, agents: s.desks.map((d) => ({ opened: d.opened, closed: d.done !== null, out: d.out })), grid: s.over ? clone(s.grid) : null,
    };
  },
  /** Le sceau du chapitre, gardé au casier par qui l'a résolu. */
  trophy: (s) => `cas-${s.season}-${s.chapter}`,
};
function end(s: ImpossibleState): Outcome {
  const won = s.desks.map((d) => d.done !== null), pts = s.desks.map((d, i) => d.opened * s.r.clue + (won[i] ? s.r.solved + (s.rounds - d.done!) * s.r.early : 0)), ranks = ranked(pts), full = s.variant === "nuit-blanche" ? 1 : s.r.tries;
  return { won: won.some(Boolean), reason: won.some(Boolean) ? "chapitre-resolu" : "chapitre-ouvert", results: s.desks.map((d, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score: pts[i]!, stars: (won[i] ? clamp(1 + Number(d.tries === full) + Number(d.tries === full && d.done! < s.rounds), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
