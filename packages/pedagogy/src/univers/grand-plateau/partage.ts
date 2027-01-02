/**
 * Le Territoire partagé. Deux alliés gèrent les mêmes pierres.
 *
 * Chaque paire a une seule couleur et un seul sac : des pierres simples, quelques barres de deux,
 * quelques coudes de trois. Chacun part de son bout du plateau. Seul compte le plus grand
 * territoire d'un seul tenant : il faut se rejoindre. Le jour où les deux moitiés se touchent, un
 * pont s'élève. Réussir tous les deux à la même manche, côte à côte, rapporte en plus.
 * « Sac léger » : moins de grandes pièces, un pont qui vaut davantage.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { COULEURS, ask, bilan, caseOf, choisir, coeur, cote, credite, flou, memeCouleur, meneurs, nCouleurs, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, autour, carre, centres, groupes, piece } from "./plan";

export const PartageRules = z.object({ ...rounds(8, 6), /** Barres de deux dans le sac d'une paire. */ bars: z.int().min(0).max(12).default(4), /** Coudes de trois. */ elbows: z.int().min(0).max(8).default(2), /** Points quand les deux moitiés se rejoignent. */ bridge: z.int().min(0).max(20).default(5), /** Points pour deux réussites côte à côte. */ hand: z.int().min(0).max(5).default(1) });
type R = z.infer<typeof PartageRules>;
export type PartageState = Coeur & { r: R; bag: [number, number][]; home: [number, number][]; joined: boolean[]; extra: number[] };
export type PartageChoice = { at: number; size: number; turn: number };
export type PartageView = Base & { /** Barres et coudes restants de chaque paire. */ bag: [number, number][]; home: [number, number][]; joined: boolean[]; /** Le plus grand territoire de chaque paire. */ main: number[][]; bridge: number };

const PLACES = [4, 6, 8, 16, 24];
const cells = (s: PartageState, c: PartageChoice) => { const p = piece(s.carte, c.at, c.size, c.turn); return p && p.every((x) => s.own[x] === LIBRE) ? p : null; };
const biggest = (s: PartageState) => { const g = groupes(s.carte, s.own, true); return Array.from({ length: nCouleurs(s) }, (_, c) => g.filter((x) => x.own === c).sort((a, b) => b.cells.length - a.cells.length || a.cells[0]! - b.cells[0]!)[0]?.cells ?? []); };
const totals = (s: PartageState) => biggest(s).map((g, c) => g.length + s.extra[c]! + (s.joined[c] ? s.r.bridge : 0));
const touches = (s: PartageState, p: readonly number[], c: number) => p.some((x) => autour(s.carte)[x]!.some((j) => s.own[j] === c));

export const partage: Engine<PartageState, PartageChoice, PartageView, R> = {
  rules: PartageRules, variants: ["classique", "leger"], seats: { min: 2, max: 24, fill: 4 }, teams: 0, room: (n) => PLACES.find((p) => p >= n) ?? 24,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, turns = o.short ? o.rules.shortRounds : o.rules.rounds, k = Math.min(COULEURS, n / 2), carte = carre(cote(n * turns * 0.95, 8, 13, 1.35)), w = carte.w, at = (x: number, y: number) => y * w + x, e = 1, f = w - 2, mid = Math.floor(w / 2), crews = n / 2 / k, light = o.variant === "leger";
    // les deux bouts d'une paire se font face ; les autres paires passent entre eux
    const home: [number, number][] = ([[at(e, mid), at(f, w - 1 - mid)], [at(mid, e), at(w - 1 - mid, f)], [at(e, e), at(f, f)], [at(f, e), at(e, f)]] as [number, number][]).slice(0, k);
    const s: PartageState = { ...coeur(o, r, carte, o.seats.map((_, i) => Math.floor(i / 2) % k)), r: o.rules, bag: home.map(() => [Math.round(o.rules.bars * crews * (light ? 0.5 : 1)), Math.round(o.rules.elbows * crews * (light ? 0.5 : 1))]), home, joined: home.map(() => false), extra: home.map(() => 0) };
    home.forEach((h, c) => { for (const x of h) s.own[x] = c; }); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.col[i]!, shares: memeCouleur,
  check(s, i, raw) {
    const c = { at: caseOf(s, raw), size: 1 + asIndex(Number(field(raw, "size") ?? 1) - 1, 3), turn: asIndex(field(raw, "turn") ?? 0, 4) }, mine = s.col[i]!; refuse(s.own[c.at] === LIBRE, "case-prise");
    refuse(c.size === 1 || s.bag[mine]![c.size - 2]! > 0, "plus-de-piece"); const p = cells(s, c); refuse(!!p, "piece-ne-tient-pas"); refuse(touches(s, p!, mine) || !s.own.some((o, k) => o === LIBRE && touches(s, [k], mine)), "trop-loin-des-tiennes"); return c;
  },
  demand: (s, _i, c) => ask(s, c.at, c.size - 1),
  bot(s, i, r) {
    const c = s.col[i]!, xy = centres(s.carte), seat = s.col.slice(0, i).filter((x) => x === c).length % 2, goal = s.home[c]![1 - seat]!, bag = s.bag[c]!, size = bag[1] && r.next() < 0.35 ? 3 : bag[0] && r.next() < 0.5 ? 2 : 1, gs = groupes(s.carte, s.own, true).filter((g) => g.own === c), side = gs.find((g) => g.cells.includes(s.home[c]![seat]!))?.cells ?? [];
    const all = (n: number) => s.own.flatMap((o, at) => (o === LIBRE ? [0, 1, 2, 3].slice(0, n === 1 ? 1 : 4).map((turn) => ({ at, size: n, turn })) : [])).filter((x) => { const p = cells(s, x); return p && touches(s, p, c); });
    const list = all(size), pool = list.length ? list : all(1).length ? all(1) : s.own.flatMap((o, at) => (o === LIBRE ? [{ at, size: 1, turn: 0 }] : [])), near = autour(s.carte);
    // on tend la main à son allié, sans perdre le fil de ses propres pierres
    return choisir(r, pool, (x) => { const p = piece(s.carte, x.at, x.size, x.turn)!, d = Math.min(...p.map((k) => Math.hypot(xy[k]!.x - xy[goal]!.x, xy[k]!.y - xy[goal]!.y))); return (s.joined[c] ? 0 : -0.9 * d) + (p.some((k) => near[k]!.some((j) => side.includes(j))) ? 1.4 : 0); }, flou(s, i, 1.8, 0.8));
  },
  resolve(prev, all) {
    const s = clone(prev), ev: Ev[] = [], laid = new Map<number, number[]>(); const moves = meneurs(s, all, ev); rates(s, moves, ev);
    const good = moves.filter((m) => m.choice && hit(m)).sort((a, b) => b.strength - a.strength || a.seat - b.seat);
    // à force égale, deux paires qui veulent la même case la laissent libre
    const want = new Map<number, { col: number; force: number }[]>(); for (const m of good) for (const x of piece(s.carte, m.choice!.at, m.choice!.size, m.choice!.turn)!) want.set(x, [...(want.get(x) ?? []), { col: s.col[m.seat]!, force: m.strength }]);
    const tied = new Set([...want].filter(([, w]) => { const top = Math.max(...w.map((x) => x.force)); return new Set(w.filter((x) => x.force > top - 1e-9).map((x) => x.col)).size > 1; }).map(([x]) => x)); for (const x of tied) ev.push({ k: "litige", t: x });
    for (const m of good) {
      const c = s.col[m.seat]!, all = piece(s.carte, m.choice!.at, m.choice!.size, m.choice!.turn)!; let size = m.choice!.size;
      // l'allié a pris la dernière grande pièce du sac : il reste toujours une pierre simple
      if (size > 1 && s.bag[c]![size - 2]! <= 0) { size = 1; ev.push({ k: "sac-vide", s: m.seat }); } else if (size > 1) s.bag[c]![size - 2]!--;
      const free = (size === m.choice!.size ? all : all.slice(0, 1)).filter((x) => s.own[x] === LIBRE && !tied.has(x)); for (const x of free) s.own[x] = c;
      laid.set(m.seat, free); credite(s, [m.seat], 10 * free.length); if (free.length) ev.push({ k: "chantier", s: m.seat, t: free[0]!, n: free.length, x: free.join(",") }); else ev.push({ k: "devance", s: m.seat, t: m.choice!.at });
    }
    const near = autour(s.carte);
    for (let c = 0; c < nCouleurs(s); c++) {
      const mates = s.col.flatMap((x, i) => (x === c && laid.get(i)?.length ? [i] : [])), pair = mates.flatMap((a, k) => mates.slice(k + 1).filter((b) => laid.get(a)!.some((x) => laid.get(b)!.some((y) => near[x]!.includes(y)))).map((b) => [a, b] as const))[0];
      if (pair && s.r.hand) { s.extra[c]! += s.r.hand; for (const i of pair) s.points[i]! += 5; ev.push({ k: "main-dans-la-main", s: pair[0], o: pair[1], n: s.r.hand }); }
      if (!s.joined[c] && groupes(s.carte, s.own, true).some((g) => g.own === c && s.home[c]!.every((h) => g.cells.includes(h)))) { s.joined[c] = true; ev.push({ k: "rejoints", o: c, n: s.r.bridge }); }
    }
    const done = s.round >= s.rounds || !s.own.includes(LIBRE); if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "partage", marge: 6 }) };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : s.own.flatMap((o, k) => (o === LIBRE && touches(s, [k], s.col[i]!) ? [k] : [])), totals(s)), bag: s.bag.map((b) => [...b] as [number, number]), home: s.home.map((h) => [...h] as [number, number]), joined: [...s.joined], main: biggest(s), bridge: s.r.bridge }),
};
