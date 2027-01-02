/**
 * Le Duel des stratèges. Un contre un, les coups annoncés en même temps.
 *
 * Trois gestes. Poser prend une case. Contrer mise sur la case où l'autre va poser : si c'est la
 * bonne, elle est à toi, et tu marques en plus. Relier prend d'un coup deux petites cases
 * voisines, avec une question plus dure, et ne se contre pas ; mais une simple pose passe devant. On ne contre
 * pas deux manches de suite. Personne ne voit rien avant que les
 * deux aient répondu. Une classe entière joue autant de duels côte à côte. « Voilé » : la
 * valeur des cases du centre ne se découvre qu'une fois prises.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { RuleError, asIndex, clamp, clone, field, hit, ranked, sum, type Engine, type Ev, type Move, type Outcome } from "../moteur";
import { ask, caseOf, choisir, coeur, flou, libres, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { GESTES, LIBRE, carre, voisines, type Geste } from "./plan";

export const DuelRules = z.object({ ...rounds(8, 6), /** Points d'un contre réussi, en plus de la case. */ parry: z.int().min(0).max(5).default(2), /** Valeur la plus haute d'une case qu'on peut relier. */ link: z.int().min(1).max(4).default(2) });
type R = z.infer<typeof DuelRules>;
/** Un plateau par paire : `own` vaut 0 pour le premier, 1 pour le second. */
type Table = { a: number; b: number; own: number[]; bonus: [number, number]; /** A contré à la manche d'avant : il faut attendre une manche. */ spent: [boolean, boolean] };
export type DuelState = Coeur & { r: R; value: number[]; tables: Table[]; veil: number[] };
export type DuelChoice = { act: Geste; at: number; to?: number };
export type DuelView = Base & {
  value: (number | null)[]; /** Ma table, et mon côté. */ table: number; side: 0 | 1 | null; /** Sièges de la table montrée. */ foes: [number, number];
  tables: { a: number; b: number; score: [number, number] }[]; parry: number; link: number; /** Je peux contrer à cette manche. */ ready: boolean;
};

/** Une case qu'on peut relier. Sous le voile, on ne dit pas ce qu'elle vaut : elle ne se relie pas. */
const small = (s: DuelState, x: number) => s.value[x]! <= s.r.link && !s.veil.includes(x);
const tableOf = (s: DuelState, seat: number) => Math.max(0, s.tables.findIndex((t) => t.a === seat || t.b === seat));
const sideOf = (t: Table, seat: number): 0 | 1 => (t.b === seat ? 1 : 0);
const score = (s: DuelState, t: Table): [number, number] => [0, 1].map((c) => sum(t.own.map((o, i) => (o === c ? s.value[i]! : 0))) + t.bonus[c as 0 | 1]) as [number, number];

export const duel: Engine<DuelState, DuelChoice, DuelView, R> = {
  rules: DuelRules, variants: ["classique", "voile"], seats: { min: 2, max: 40, fill: 2 }, teams: 2, room: (n) => Math.min(40, Math.max(2, n + (n % 2))),
  setup(o) {
    const r = new Rng(o.seed), carte = carre(5), base = coeur(o, r, carte, o.seats.map((x) => x.team), 5), half = Array.from({ length: 12 }, (_, i) => (i < 3 ? 3 : i < 7 ? 2 : 1)), v = r.shuffle(half);
    // le même plateau pour tous les duels ; ses deux moitiés se répondent
    const value = [...v, 4, ...[...v].reverse()], sides = [0, 1].map((t) => o.seats.flatMap((x, i) => (x.team === t ? [i] : [])));
    return { ...base, r: o.rules, value, veil: o.variant === "voile" ? [6, 7, 8, 11, 12, 13, 16, 17, 18] : [], tables: sides[0]!.slice(0, sides[1]!.length).map((a, k) => ({ a, b: sides[1]![k]!, own: base.own.map(() => LIBRE), bonus: [0, 0], spent: [false, false] })) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: (s, i) => s.tables.some((t) => t.a === i || t.b === i),
  // chacun joue son duel : personne n'attend personne
  camp: () => null, shares: () => false,
  check(s, i, raw) {
    const t = s.tables[tableOf(s, i)]!, act = GESTES.find((g) => g === field(raw, "act")), at = caseOf(s, raw); if (!act) throw new RuleError("invalide");
    refuse(t.own[at] === LIBRE, "case-prise"); refuse(act !== "contrer" || !t.spent[sideOf(t, i)], "contre-repos"); if (act !== "relier") return { act, at };
    const to = asIndex(field(raw, "to"), s.own.length); refuse(t.own[to] === LIBRE, "case-prise"); refuse(voisines(s.carte)[at]!.includes(to), "pas-voisines"); refuse(small(s, at) && small(s, to), "case-trop-haute"); return { act, at, to };
  },
  demand: (s, _i, c) => ask(s, c.at, c.act === "relier" ? 1 : 0),
  bot(s, i, r) {
    const t = s.tables[tableOf(s, i)]!, near = voisines(s.carte), free = libres(t.own), v = (x: number) => (s.veil.includes(x) ? 2 : s.value[x]!), top = Math.max(...free.map(v)), rich = free.filter((x) => v(x) === top).length;
    const list: DuelChoice[] = free.flatMap((at) => [{ act: "poser" as const, at }, ...(v(at) === top && !t.spent[sideOf(t, i)] ? [{ act: "contrer" as const, at }] : []), ...near[at]!.filter((to) => to > at && t.own[to] === LIBRE && small(s, at) && small(s, to)).map((to) => ({ act: "relier" as const, at, to }))]);
    return choisir(r, list, (c) => (c.act === "poser" ? v(c.at) : c.act === "contrer" ? (0.75 * v(c.at) + 0.5 * s.r.parry) / Math.sqrt(rich) : 0.8 * (v(c.at) + v(c.to!))), flou(s, i, 2.6, 1.4));
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])); rates(s, moves, ev);
    s.tables.forEach((t) => {
      const both = [t.a, t.b], ms = both.map((x) => by.get(x)).map((m) => (m?.choice && hit(m) ? m : null)) as [Move<DuelChoice> | null, Move<DuelChoice> | null], take = (c: 0 | 1, at: number, k: string, n = s.value[at]!) => { t.own[at] = c; s.points[both[c]!]! += n; ev.push({ k, s: both[c]!, t: at, n: s.value[at]!, to: both }); };
      const pose = ms.map((m) => (m?.choice!.act === "poser" ? m.choice!.at : null)), parry = ms.map((m) => (m?.choice!.act === "contrer" ? m.choice!.at : null));
      if (pose[0] !== null && pose[0] === pose[1]) {
        const gap = ms[0]!.strength - ms[1]!.strength; if (Math.abs(gap) < 1e-9) ev.push({ k: "litige", t: pose[0]!, to: both }); else { const c = gap > 0 ? 0 : 1; take(c, pose[0]!, "pose"); ev.push({ k: "devance", s: both[1 - c]!, t: pose[0]!, to: both }); }
      } else for (const c of [0, 1] as const) {
        const at = pose[c]; if (at === null || at === undefined) continue;
        if (parry[1 - c] === at) { const d = (1 - c) as 0 | 1; t.bonus[d] += s.r.parry; take(d, at, "contre", s.value[at]! + s.r.parry); } else take(c, at, "pose");
      }
      for (const c of [0, 1] as const) if (parry[c] !== null && pose[1 - c] !== parry[c]) ev.push({ k: "contre-vide", s: both[c]!, t: parry[c]!, to: both });
      t.spent = [parry[0] !== null, parry[1] !== null];
      // relier passe après : une case prise à la même manche n'est plus à relier, une case visée par deux liens reste libre
      const link = ms.map((m) => (m?.choice!.act === "relier" ? [m.choice!.at, m.choice!.to!].filter((x) => t.own[x] === LIBRE) : []));
      const clash = link[0]!.filter((x) => link[1]!.includes(x)); for (const x of clash) ev.push({ k: "litige", t: x, to: both });
      for (const c of [0, 1] as const) for (const x of link[c]!) if (!clash.includes(x)) take(c, x, "lien");
    });
    const done = s.round >= s.rounds || s.tables.every((t) => !t.own.includes(LIBRE)); if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: end(s) };
  },
  view(s, i) {
    const k = i === null ? 0 : tableOf(s, i), t = s.tables[k]!, side = i === null ? null : sideOf(t, i), sc = score(s, t);
    return { ...vue(s, i, i === null ? [] : libres(t.own), sc), own: [...t.own], mine: side, value: s.value.map((v, x) => (s.veil.includes(x) && t.own[x] === LIBRE ? null : v)), table: k, side, foes: [t.a, t.b], tables: s.tables.map((x) => ({ a: x.a, b: x.b, score: score(s, x) })), parry: s.r.parry, link: s.r.link, ready: side !== null && !t.spent[side] };
  },
};
function end(s: DuelState): Outcome {
  const mine = s.col.map((_, i) => { const t = s.tables[tableOf(s, i)]!, c = sideOf(t, i), sc = score(s, t); return { got: sc[c], foe: sc[1 - c]! }; }), ranks = ranked(mine.map((m) => m.got)), even = mine.every((m) => m.got === m.foe);
  return { won: !even, reason: even ? "egalite" : "duel", results: mine.map((m, i) => { const won = m.got > m.foe; return { seat: i, won, rank: ranks[i]!, score: m.got, stars: (won ? clamp(1 + Number(s.right[i]! >= s.round * 0.6) + Number(m.got - m.foe >= 4), 1, 3) : m.got === m.foe ? 1 : 0) as 0 | 1 | 2 | 3 }; }) };
}
