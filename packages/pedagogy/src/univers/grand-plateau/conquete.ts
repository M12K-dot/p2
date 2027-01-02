/**
 * La Conquête. Chaque bonne réponse pose une pierre, à côté des siennes.
 *
 * Plus on va vers le centre, plus la case vaut, et plus la question est dure. Une case libre que
 * deux de tes pierres touchent, et aucune autre couleur, est une clairière : elle compte pour toi.
 * Espacer ses pierres rapporte donc autant que les serrer, tant que personne ne s'y glisse. Variante « semis » : on pose où l'on veut.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, hit, sum, type Engine, type Ev } from "../moteur";
import { COULEURS, abords, arbitre, ask, bilan, caseOf, choisir, coeur, coins, cote, credite, flou, libres, memeCouleur, nCouleurs, parQuatre, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, autour, carre, centres, clairieres, voisines, type Carte } from "./plan";

export const ConqueteRules = z.object({ ...rounds(8, 5), /** Points par clairière. */ clearing: z.int().min(0).max(3).default(1) });
type R = z.infer<typeof ConqueteRules>;
export type ConqueteState = Coeur & { r: R; value: number[] };
export type ConqueteChoice = { at: number };
export type ConqueteView = Base & { value: number[]; /** À qui revient chaque case libre, en l'état. */ clear: number[] };

/** Valeur d'une case : trois au centre, deux autour, un près des bords. */
export const reliefs = (c: Carte): number[] => { const m = (c.w - 1) / 2; return centres(c).map(({ x, y }) => { const d = Math.max(Math.abs(x - m), Math.abs(y - m)) / (m || 1); return d <= 0.34 ? 3 : d <= 0.67 ? 2 : 1; }); };
/** Clairières qu'une pierre ouvre à sa couleur, ou gâche aux autres. */
const gain = (s: ConqueteState, at: number, c: number) => { const own = [...s.own], n = (o: number[]) => clairieres(s.carte, o).reduce((a, x) => a + (x === c ? 1 : x >= 0 ? -0.4 : 0), 0), was = n(own); own[at] = c; return s.r.clearing * (n(own) - was); };
const totals = (s: ConqueteState) => { const cl = clairieres(s.carte, s.own); return Array.from({ length: nCouleurs(s) }, (_, c) => sum(s.own.map((o, i) => (o === c ? s.value[i]! : 0))) + s.r.clearing * cl.filter((x) => x === c).length); };
const open = (s: ConqueteState, seat: number) => (s.variant === "semis" ? libres(s.own) : abords(s, s.col[seat]!));
/** Ce que rapporte une case : sa valeur, un peu de place prise aux autres, un passage fermé. */
export function envie(s: Pick<Coeur, "carte" | "own">, value: readonly number[], at: number, c: number): number {
  const near = voisines(s.carte)[at]!, foes = near.filter((j) => s.own[j]! >= 0 && s.own[j] !== c).length, free = near.filter((j) => s.own[j] === LIBRE).length, all = autour(s.carte)[at]!.filter((j) => s.own[j] === c).length;
  return value[at]! + 0.45 * foes + 0.2 * free - 0.18 * Math.max(0, all - 1);
}

export const conquete: Engine<ConqueteState, ConqueteChoice, ConqueteView, R> = {
  rules: ConqueteRules, variants: ["classique", "semis"], seats: { min: 1, max: 24, fill: 4 }, teams: 0, room: parQuatre(24),
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortRounds : o.rules.rounds, carte = carre(cote(o.seats.length * n * 0.8 + 4)), col = o.seats.map((_, i) => i % COULEURS), s: ConqueteState = { ...coeur(o, r, carte, col), r: o.rules, value: reliefs(carte) };
    coins(carte).slice(0, nCouleurs(s)).forEach((at, c) => { s.own[at] = c; });
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.col[i]!, shares: memeCouleur,
  check(s, i, raw) { const at = caseOf(s, raw); refuse(s.own[at] === LIBRE, "case-prise"); refuse(open(s, i).includes(at), "trop-loin-des-tiennes"); return { at }; },
  demand: (s, _i, c) => ask(s, c.at, s.value[c.at]! - 1),
  bot: (s, i, r) => ({ at: choisir(r, open(s, i), (at) => envie(s, s.value, at, s.col[i]!) + gain(s, at, s.col[i]!), flou(s, i, 3)) }),
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], before = clairieres(s.carte, s.own); rates(s, moves, ev);
    for (const p of arbitre(s, moves.filter((m) => m.choice && hit(m)).map((m) => ({ seat: m.seat, at: m.choice!.at, strength: m.strength })), ev)) { s.own[p.at] = p.col; credite(s, p.seats, 10 * s.value[p.at]!); for (const i of p.seats) ev.push({ k: "pose", s: i, t: p.at, n: s.value[p.at]! }); }
    const now = clairieres(s.carte, s.own);
    for (let c = 0; c < nCouleurs(s); c++) { const n = now.filter((x) => x === c).length; if (n > before.filter((x) => x === c).length) ev.push({ k: "clairiere", o: c, n }); }
    const done = s.round >= s.rounds || !s.own.includes(LIBRE); if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "conquete" }) };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : open(s, i), totals(s)), value: [...s.value], clear: clairieres(s.carte, s.own) }),
};
