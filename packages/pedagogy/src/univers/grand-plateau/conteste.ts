/**
 * Le Territoire contesté. Deux camps, une colline, et son sommet qui change de main.
 *
 * À chaque manche, le camp qui tient le plus de cases du sommet marque. Une pierre a une
 * assise, de un à trois : on peut caler la sienne, ou pousser celle d'en face. Sans assise, elle
 * change de couleur. « Sommet mobile » : toutes les trois manches, la zone à tenir se déplace,
 * et la prochaine est annoncée.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, hit, type Engine, type Ev } from "../moteur";
import { ask, bilan, caseOf, choisir, coeur, flou, memeCouleur, meneurs, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, centres, voisines, type Carte } from "./plan";

export const ContesteRules = z.object({ ...rounds(8, 6), /** Points par manche pour qui tient le sommet. */ hold: z.int().min(1).max(10).default(3), /** Points en plus quand on le tient en entier. */ whole: z.int().min(0).max(10).default(2), /** Assise la plus haute d'une pierre. */ grip: z.int().min(1).max(5).default(3), goal: z.int().min(5).max(60).default(18) });
type R = z.infer<typeof ContesteRules>;
export type ContesteState = Coeur & { r: R; grip: number[]; top: number[]; next: number[] | null; holder: number | null; score: [number, number] };
export type ContesteChoice = { at: number };
export type ContesteView = Base & { grip: number[]; gripMax: number; top: number[]; next: number[] | null; holder: number | null; goal: number; held: number[] };

const STEP = 3;
const disc = (c: Carte, at: number, R: number) => { const xy = centres(c), o = xy[at]!; return xy.flatMap((p, i) => (Math.hypot(p.x - o.x, p.y - o.y) <= R + 0.1 ? [i] : [])); };
const middle = (c: Carte) => (centres(c).length - 1) / 2;
/** Cases qu'un camp peut toucher : les siennes, et ce qui les touche. */
const open = (s: ContesteState, c: number) => { const near = voisines(s.carte); return s.own.flatMap((o, i) => (o === c ? (s.grip[i]! < s.r.grip ? [i] : []) : near[i]!.some((j) => s.own[j] === c) ? [i] : [])); };
const held = (s: ContesteState) => [0, 1].map((c) => s.top.filter((i) => s.own[i] === c).length);
/** Prochain sommet : une autre butte, loin de l'actuelle, à égale distance des deux camps. */
function shift(s: ContesteState, r: Rng): number[] {
  const xy = centres(s.carte), m = middle(s.carte), now = s.top[Math.floor(s.top.length / 2)]!, R = s.top.length > 7 ? 2 : 1, row = xy.flatMap((p, i) => (Math.abs(p.y - xy[m]!.y) < 0.1 && Math.abs(p.x) <= s.carte.w - R && i !== now ? [i] : []));
  return disc(s.carte, r.pick(row.filter((i) => Math.abs(xy[i]!.x - xy[now]!.x) >= 1.5)), R);
}

export const conteste: Engine<ContesteState, ContesteChoice, ContesteView, R> = {
  rules: ContesteRules, variants: ["classique", "mobile"], seats: { min: 1, max: 40, fill: 6 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, carte: Carte = { forme: "colline", w: n <= 8 ? 3 : n <= 20 ? 4 : 5, h: 0 }, s: ContesteState = { ...coeur(o, r, carte, o.seats.map((x) => x.team)), r: o.rules, grip: [], top: [], next: null, holder: null, score: [0, 0] };
    const xy = centres(carte), edge = Math.max(...xy.map((p) => p.y));
    // chaque camp part de son versant : le bas et le haut de la colline
    s.own = xy.map((p) => (p.y > edge - 0.1 ? 0 : p.y < -edge + 0.1 ? 1 : LIBRE)); s.grip = s.own.map((x) => (x === LIBRE ? 0 : 1));
    s.top = disc(carte, middle(carte), n <= 20 ? 1 : 2); if (s.variant === "mobile") s.next = shift(s, r);
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, shares: memeCouleur,
  check(s, i, raw) { const at = caseOf(s, raw), c = s.col[i]!; refuse(s.own[at] !== c || s.grip[at]! < s.r.grip, "assise-pleine"); refuse(open(s, c).includes(at), "trop-loin-des-tiennes"); return { at }; },
  demand: (s, i, c) => ask(s, c.at, s.own[c.at] === 1 - s.col[i]! ? 1 : 0),
  bot(s, i, r) {
    const c = s.col[i]!, top = new Set(s.top), soon = new Set(s.next ?? []), xy = centres(s.carte), mid = xy[s.top[Math.floor(s.top.length / 2)]!]!;
    return { at: choisir(r, open(s, c), (at) => (top.has(at) ? 3 : soon.has(at) ? 1.6 : 0) + (s.own[at] === c ? (top.has(at) && voisines(s.carte)[at]!.some((j) => s.own[j] === 1 - c) ? 0.3 : -2) : s.own[at] === LIBRE ? 1 : 1.4 / s.grip[at]!) - 0.45 * Math.hypot(xy[at]!.x - mid.x, xy[at]!.y - mid.y), flou(s, i, 3, 1)) };
  },
  resolve(prev, all, r) {
    const s = clone(prev), ev: Ev[] = []; const moves = meneurs(s, all, ev); rates(s, moves, ev);
    const good = moves.filter((m) => m.choice && hit(m));
    for (const at of [...new Set(good.map((m) => m.choice!.at))].sort((a, b) => a - b)) {
      const ms = good.filter((m) => m.choice!.at === at), by = [0, 1].map((c) => ms.filter((m) => s.col[m.seat] === c)), o = s.own[at]!;
      if (o === LIBRE) {
        const gap = by[0]!.length - by[1]!.length; if (!gap) { ev.push({ k: "litige", t: at }); continue; }
        const c = gap > 0 ? 0 : 1; s.own[at] = c; s.grip[at] = Math.min(s.r.grip, Math.abs(gap));
        for (const m of ms) if (s.col[m.seat] === c) { s.points[m.seat]! += 10; ev.push({ k: "pose", s: m.seat, t: at }); } else ev.push({ k: "devance", s: m.seat, t: at });
        continue;
      }
      const left = s.grip[at]! + by[o]!.length - by[1 - o]!.length;
      for (const m of by[o]!) { s.points[m.seat]! += 6; ev.push({ k: "cale", s: m.seat, t: at }); }
      for (const m of by[1 - o]!) { s.points[m.seat]! += 10; ev.push({ k: "pousse", s: m.seat, t: at }); }
      if (left <= 0) { s.own[at] = 1 - o; s.grip[at] = 1; ev.push({ k: "bascule", t: at, o: 1 - o }); } else s.grip[at] = Math.min(s.r.grip, left);
    }
    // tenir ne suffit pas : un camp dont personne n'a réussi ne marque rien à cette manche
    const h = held(s), lead = h[0] === h[1] ? null : h[0]! > h[1]! ? 0 : 1, who = lead !== null && good.some((m) => s.col[m.seat] === lead) ? lead : null;
    if (who !== null) { const n = s.r.hold + (h[who] === s.top.length ? s.r.whole : 0); s.score[who as 0 | 1] += n; ev.push({ k: who === s.holder ? "sommet" : "sommet-pris", o: who, n }); } else ev.push({ k: "sommet-nul" });
    s.holder = lead;
    const done = s.round >= s.rounds || (s.score[0] !== s.score[1] && Math.max(...s.score) >= s.r.goal); if (done) return { state: s, events: ev, outcome: bilan(s, s.score, { reason: "sommet", marge: 6 }) };
    if (s.next && s.round % STEP === 0) { s.top = s.next; s.next = shift(s, r); s.holder = null; ev.push({ k: "sommet-bouge" }); }
    s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : open(s, s.col[i]!), [...s.score]), grip: [...s.grip], gripMax: s.r.grip, top: [...s.top], next: s.next && [...s.next], holder: s.holder, goal: s.r.goal, held: held(s) }),
};
