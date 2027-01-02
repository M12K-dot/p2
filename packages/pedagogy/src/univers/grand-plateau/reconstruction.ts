/**
 * La Reconstruction. Partir d'une position perdue, tous ensemble.
 *
 * La grande porte est en ruine. Un bloc ne tient que sur deux blocs posés, ou sur le sol. Les
 * clés de voûte demandent une question plus dure ; en place, chacune entraîne un bloc de plus.
 * Deux joueurs qui visent le même bloc ne se gênent pas : le second pose le bloc voisin.
 * « Marée » : l'eau monte à date annoncée et noie les emplacements encore vides du bas. Elle ne
 * touche jamais un bloc posé.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, hit, sum, type Engine, type Ev } from "../moteur";
import { ask, caseOf, choisir, coeur, ensemble, flou, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, NOYE, ROCHER, centres, voisines, type Carte } from "./plan";

export const ReconstructionRules = z.object({ ...rounds(9, 6), /** Blocs à poser par élève et par manche. Plus haut : plus dur. */ toughness: z.number().min(0.2).max(1.5).default(0.62), /** Blocs entraînés par une clé de voûte. */ key: z.int().min(0).max(4).default(1), /** Manches entre deux montées de l'eau. */ tide: z.int().min(1).max(6).default(2), /** Part du plan que l'eau peut noyer avant que tout soit perdu, en pour cent. */ drown: z.int().min(0).max(60).default(12) });
type R = z.infer<typeof ReconstructionRules>;
/** `own` : LIBRE un emplacement du plan, 0 un bloc debout, ROCHER hors du plan, NOYE sous l'eau. */
export type ReconstructionState = Coeur & { r: R; keys: number[]; goal: number; water: number; lost: number; laid: number };
export type ReconstructionChoice = { at: number };
export type ReconstructionView = Base & { keys: number[]; /** Blocs encore à poser pour gagner. */ need: number; goal: number; laid: number; /** Rangs sous l'eau ; manche de la prochaine montée. */ water: number; rise: number | null };

/** Un guerrier attend qu'un élève réussisse : il pèse d'autant moins dans le travail à faire que les élèves sont peu nombreux. */
const help = (pupils: number) => (pupils ? 1.04 * (1 - 0.4 ** pupils) : 1);
/** Dessous d'un bloc ; vide pour le rang du sol. */
const under = (c: Carte, at: number) => voisines(c)[at]!.filter((j) => j > at + 1);
/** Un appui : un bloc debout, ou un emplacement noyé, que l'eau porte. */
const firm = (s: Pick<ReconstructionState, "own">, j: number) => s.own[j] === 0 || s.own[j] === NOYE;
const holds = (s: Pick<ReconstructionState, "carte" | "own">, at: number) => under(s.carte, at).every((j) => firm(s, j) || s.own[j] === ROCHER);
const open = (s: ReconstructionState) => s.own.flatMap((o, i) => (o === LIBRE && holds(s, i) ? [i] : []));
const empty = (s: ReconstructionState) => s.own.filter((o) => o === LIBRE).length;

export const reconstruction: Engine<ReconstructionState, ReconstructionChoice, ReconstructionView, R> = {
  rules: ReconstructionRules, variants: ["classique", "maree"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortRounds : o.rules.rounds, work = Math.max(5, Math.round(sum(o.seats.map((x) => (x.bot ? help(o.seats.filter((y) => !y.bot).length) : 1))) * n * o.rules.toughness));
    // assez grand pour le travail à faire, et un tiers encore debout
    let w = 7, h = 6; while (w * h * 0.56 < work * 1.45 && w < 15) { w++; if (w % 5 > 1) h++; }
    const carte: Carte = { forme: "mur", w, h }, base = coeur(o, r, carte, o.seats.map(() => 0)), xy = centres(carte), m = (w - 0.5) / 2, s: ReconstructionState = { ...base, r: o.rules, keys: [], goal: 0, water: 0, lost: 0, laid: 0 };
    // une porte : deux tours, un passage voûté, un fronton
    s.own = xy.map((p) => { const d = Math.abs(p.x - m), up = h - 1 - p.y; return (d < w * 0.15 && up < h * 0.38) || (d < w * 0.33 && up > h - 2) || (d >= w * 0.33 && up > h - 1 - (w > 9 ? 1 : 0)) || (d > w * 0.3 && d < w * 0.4 && up > h - 2) ? ROCHER : LIBRE; });
    const plan = s.own.flatMap((x, i) => (x === LIBRE ? [i] : [])), standing = Math.max(0, plan.length - work);
    for (let k = 0; k < standing; k++) { const can = open(s); if (!can.length) break; s.own[can[Math.floor(r.next() ** 1.5 * can.length)]!] = 0; }
    s.goal = empty(s); const still = s.own.flatMap((x, i) => (x === LIBRE ? [i] : [])); s.keys = r.shuffle(still.filter((i) => under(carte, i).length)).slice(0, Math.max(2, Math.round(s.goal / 8))).sort((a, b) => a - b);
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, shares: () => true,
  check(s, _i, raw) { const at = caseOf(s, raw); refuse(s.own[at] !== 0, "deja-debout"); refuse(s.own[at] === LIBRE, "hors-du-plan"); refuse(holds(s, at), "rien-dessous"); return { at }; },
  demand: (s, _i, c) => ask(s, c.at, s.keys.includes(c.at) ? 1 : 0),
  bot: (s, i, r) => ({ at: choisir(r, open(s), (at) => (s.keys.includes(at) ? 1.6 : 0) + 0.12 * at / s.carte.w, flou(s, i, 2.4, 1.2)) }),
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = []; rates(s, moves, ev);
    const xy = centres(s.carte), near = (at: number) => open(s).sort((a, b) => Math.hypot(xy[a]!.x - xy[at]!.x, xy[a]!.y - xy[at]!.y) - Math.hypot(xy[b]!.x - xy[at]!.x, xy[b]!.y - xy[at]!.y) || a - b)[0];
    for (const m of [...moves].sort((a, b) => b.strength - a.strength || a.seat - b.seat)) if (m.choice && hit(m)) {
      const at = s.own[m.choice.at] === LIBRE ? m.choice.at : near(m.choice.at); if (at === undefined) continue;
      s.own[at] = 0; s.laid++; const key = s.keys.includes(at); s.points[m.seat]! += key ? 20 : 10; ev.push({ k: key ? "cle" : "bloc", s: m.seat, t: at });
      if (key) for (let k = 0; k < s.r.key; k++) { const more = near(at); if (more === undefined) break; s.own[more] = 0; s.laid++; ev.push({ k: "entraine", s: m.seat, o: at, t: more }); }
    }
    if (!empty(s)) return { state: s, events: ev, outcome: ensemble(s, true, s.lost ? "porte-debout-maree" : "porte-debout", Number(s.round < s.rounds) + Number(!s.lost && s.round <= Math.ceil(s.rounds * 0.85))) };
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: ensemble(s, false, "porte-inachevee", 0) };
    if (s.variant === "maree" && s.round % s.r.tide === 0 && s.water < s.carte.h - 2) {
      const row = s.carte.h - 1 - s.water, gone = s.own.flatMap((o, i) => (o === LIBRE && Math.floor(i / s.carte.w) === row ? [i] : [])); s.water++;
      for (const i of gone) s.own[i] = NOYE; s.lost += gone.length; ev.push({ k: "maree", n: gone.length, t: row, x: gone.join(",") });
      if (s.lost > (s.goal * s.r.drown) / 100) return { state: s, events: ev, outcome: ensemble(s, false, "porte-noyee", 0) };
      if (!empty(s)) return { state: s, events: ev, outcome: ensemble(s, true, "porte-debout-maree", 0) };
    }
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : open(s), [s.goal - empty(s)]), keys: s.keys.filter((k) => s.own[k] === LIBRE), need: empty(s), goal: s.goal, laid: s.laid, water: s.water, rise: s.variant === "maree" && s.water < s.carte.h - 2 ? Math.ceil(s.round / s.r.tide) * s.r.tide : null }),
};
