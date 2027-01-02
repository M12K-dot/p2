/**
 * Le Plateau mystérieux. Les cases cachent leur matière, et parfois une gemme.
 *
 * On ne sait pas ce qu'on va devoir répondre avant d'avoir choisi. Une case ouverte montre
 * combien de gemmes la touchent : les filons se devinent. Sonder est plus facile et ne prend
 * rien, mais apprend à ta couleur seule la matière d'une case et si elle cache une gemme. Rien de
 * caché ne quitte le serveur. « Échos privés » : les nombres ne se montrent qu'à qui a ouvert.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, field, hit, levelOf, type Engine, type Ev } from "../moteur";
import { COULEURS, arbitre, bilan, caseOf, choisir, coeur, cote, credite, flou, libres, memeCouleur, nCouleurs, parQuatre, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, autour, carre } from "./plan";

export const MysterieuxRules = z.object({ ...rounds(8, 6), /** Points par gemme. */ gem: z.int().min(2).max(10).default(4), /** Part de cases à gemme, en pour cent. */ rich: z.int().min(10).max(50).default(28) });
type R = z.infer<typeof MysterieuxRules>;
export type MysterieuxState = Coeur & { r: R; gem: boolean[]; /** Cases sondées par chaque couleur. */ known: number[][] };
export type MysterieuxChoice = { at: number; sonde: boolean };
/** `zone` vaut -1 tant que la case garde sa matière pour elle. `count` : gemmes alentour, null si on ne le sait pas. */
export type MysterieuxView = Base & { gem: (boolean | null)[]; count: (number | null)[]; known: number[]; left: number };

const around = (s: MysterieuxState, at: number) => autour(s.carte)[at]!.filter((j) => s.gem[j]).length;
const totals = (s: MysterieuxState) => Array.from({ length: nCouleurs(s) }, (_, c) => s.own.reduce((n, o, i) => n + (o === c ? (s.gem[i] ? s.r.gem : 1) : 0), 0));
const reads = (s: MysterieuxState, i: number, c: number | null) => s.own[i]! >= 0 && (s.variant !== "echos" || s.own[i] === c);
/** Chance qu'une case cache une gemme, d'après ce que cette couleur voit : la même lecture qu'un élève. */
function guess(s: MysterieuxState, at: number, c: number): number {
  if (s.known[c]!.includes(at)) return s.gem[at] ? 1 : 0;
  const near = autour(s.carte), seen = near[at]!.filter((j) => reads(s, j, c)); if (!seen.length) return s.r.rich / 100;
  return Math.max(...seen.map((j) => { const hidden = near[j]!.filter((k) => s.own[k] === LIBRE), found = near[j]!.filter((k) => s.own[k]! >= 0 && s.gem[k]).length; return hidden.length ? (around(s, j) - found) / hidden.length : 0; }));
}

export const mysterieux: Engine<MysterieuxState, MysterieuxChoice, MysterieuxView, R> = {
  rules: MysterieuxRules, variants: ["classique", "echos"], seats: { min: 1, max: 24, fill: 4 }, teams: 0, room: parQuatre(24),
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortRounds : o.rules.rounds, carte = carre(cote(o.seats.length * n * 0.7, 6, 12, 1.5)), base = coeur(o, r, carte, o.seats.map((_, i) => i % COULEURS)), size = base.own.length, near = autour(carte);
    const s: MysterieuxState = { ...base, r: o.rules, zone: base.own.map(() => r.int(0, base.topics.length - 1)), gem: base.own.map(() => false), known: [] };
    s.known = Array.from({ length: nCouleurs(s) }, () => []);
    // des filons plutôt que des gemmes éparpillées : c'est ce qui rend les nombres lisibles
    let left = Math.round((size * o.rules.rich) / 100); const all = s.own.map((_, i) => i);
    while (left > 0) { let at = r.pick(all); for (let k = 0; k < 4 && left > 0; k++) { if (!s.gem[at]) { s.gem[at] = true; left--; } at = r.pick(near[at]!); } }
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.col[i]!, shares: memeCouleur,
  check(s, i, raw) { const at = caseOf(s, raw), sonde = field(raw, "sonde") === true; refuse(s.own[at] === LIBRE, "case-ouverte"); refuse(!sonde || !s.known[s.col[i]!]!.includes(at), "deja-sondee"); return { at, sonde }; },
  demand: (s, _i, c) => ({ topic: s.topics[s.zone[c.at]!]!.id, difficulty: levelOf(s.base - Number(c.sonde)) }),
  bot(s, i, r) {
    const c = s.col[i]!, list = libres(s.own).flatMap((at) => [{ at, sonde: false }, ...(s.known[c]!.includes(at) ? [] : [{ at, sonde: true }])]);
    return choisir(r, list, (x) => (x.sonde ? (s.round < s.rounds - 1 ? 0.4 : -9) : 1 + (s.r.gem - 1) * guess(s, x.at, c)), flou(s, i, 4));
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = []; rates(s, moves, ev);
    const good = moves.filter((m) => m.choice && hit(m)), mates = (c: number) => s.col.flatMap((x, i) => (x === c ? [i] : []));
    for (const p of arbitre(s, good.filter((m) => !m.choice!.sonde).map((m) => ({ seat: m.seat, at: m.choice!.at, strength: m.strength })), ev)) { s.own[p.at] = p.col; credite(s, p.seats, 10 * (s.gem[p.at] ? s.r.gem : 1)); for (const i of p.seats) ev.push({ k: s.gem[p.at] ? "gemme" : "pose", s: i, t: p.at, ...(s.gem[p.at] ? { n: s.r.gem } : {}) }); }
    for (const m of good) if (m.choice!.sonde) {
      const c = s.col[m.seat]!, at = m.choice!.at; if (!s.known[c]!.includes(at)) s.known[c]!.push(at); s.points[m.seat]! += 4;
      ev.push({ k: "sonde", s: m.seat, t: at, n: Number(s.gem[at]), to: mates(c) }, { k: "sonde-autre", s: m.seat, to: s.col.flatMap((x, i) => (x === c ? [] : [i])) });
    }
    const done = s.round >= s.rounds || !s.own.includes(LIBRE); if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "gemmes", marge: 5 }) };
  },
  view(s, i) {
    const c = i === null ? null : s.col[i]!, mine = c === null ? [] : s.known[c]!, sees = (k: number) => s.own[k]! >= 0 || mine.includes(k);
    return { ...vue(s, i, i === null ? [] : libres(s.own), totals(s)), zone: s.zone.map((z, k) => (sees(k) ? z : -1)), gem: s.gem.map((g, k) => (sees(k) ? g : null)), count: s.own.map((_, k) => (reads(s, k, c) ? around(s, k) : null)), known: [...mine], left: s.gem.filter((g, k) => g && s.own[k] === LIBRE).length };
  },
};
