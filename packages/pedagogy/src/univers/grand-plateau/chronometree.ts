/**
 * La Conquête chronométrée. Un temps total par joueur, à répartir comme on veut.
 *
 * Chacun a un sablier pour toute la partie. Seul le temps passé sur la question le vide, jamais
 * celui du choix. On décide de la taille du chantier : une, deux ou trois pierres d'un coup, avec
 * une question plus difficile. Sablier vide : on regarde la fin, ses pierres restent. Le temps
 * gardé rapporte un peu, moins qu'une pierre. Une question laissée ouverte ne coûte jamais plus que
 * `cap` : une pause ne ruine personne. « Sabliers inégaux » : moins de temps, chantiers moins durs.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { asIndex, clamp, clone, field, hit, type Engine, type Ev } from "../moteur";
import { COULEURS, bilan, caseOf, choisir, coeur, cote, credite, flou, libres, memeCouleur, nCouleurs, parQuatre, rates, refuse, rounds, ask, vue, type Base, type Coeur } from "./commun";
import { LIBRE, carre, piece, voisines } from "./plan";

export const ChronometreeRules = z.object({ ...rounds(9, 6), /** Secondes de sablier par manche de la partie. */ budget: z.int().min(20).max(180).default(50), /** Temps le plus long compté pour une question. */ cap: z.int().min(30).max(300).default(120), /** Secondes gardées qui valent un point. */ save: z.int().min(10).max(120).default(45) });
type R = z.infer<typeof ChronometreeRules>;
export type ChronometreeState = Coeur & { r: R; left: number[]; full: number };
export type ChronometreeChoice = { at: number; size: number; turn: number };
export type ChronometreeView = Base & { /** Secondes restantes de chacun. */ left: number[]; full: number; cap: number; save: number };

const cells = (s: ChronometreeState, c: ChronometreeChoice) => { const p = piece(s.carte, c.at, c.size, c.turn); return p && p.every((x) => s.own[x] === LIBRE) ? p : null; };
const totals = (s: ChronometreeState) => Array.from({ length: nCouleurs(s) }, (_, c) => { const mates = s.left.filter((_, i) => s.col[i] === c); return s.own.filter((o) => o === c).length + Math.floor(mates.reduce((a, x) => a + x, 0) / mates.length / s.r.save); });

export const chronometree: Engine<ChronometreeState, ChronometreeChoice, ChronometreeView, R> = {
  rules: ChronometreeRules, variants: ["classique", "serre"], seats: { min: 1, max: 24, fill: 4 }, teams: 0, room: parQuatre(24),
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortRounds : o.rules.rounds, carte = carre(cote(o.seats.length * n * 1.25, 8, 13, 1.35)), full = Math.round(n * o.rules.budget * (o.variant === "serre" ? 0.7 : 1));
    return { ...coeur(o, r, carte, o.seats.map((_, i) => i % COULEURS)), r: o.rules, left: o.seats.map(() => full), full };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: (s, i) => s.left[i]! > 0, camp: (s, i) => s.col[i]!, shares: memeCouleur,
  check(s, _i, raw) { const c = { at: caseOf(s, raw), size: 1 + asIndex(Number(field(raw, "size")) - 1, 3), turn: asIndex(field(raw, "turn") ?? 0, 4) }; refuse(s.own[c.at] === LIBRE, "case-prise"); refuse(!!cells(s, c), "piece-ne-tient-pas"); return c; },
  demand: (s, _i, c) => ask(s, c.at, c.size - 1 - Number(s.variant === "serre")),
  bot(s, i, r) {
    const near = voisines(s.carte), c = s.col[i]!, room = libres(s.own), pace = s.left[i]! / (s.rounds - s.round + 1), size = pace > 44 ? 3 : pace > 26 ? 2 : 1;
    const list = room.flatMap((at) => [0, 1, 2, 3].slice(0, size === 1 ? 1 : 4).map((turn) => ({ at, size, turn }))).filter((x) => cells(s, x));
    return choisir(r, list.length ? list : room.map((at) => ({ at, size: 1, turn: 0 })), (x) => piece(s.carte, x.at, x.size, x.turn)!.reduce((n, k) => n + 0.3 * near[k]!.filter((j) => s.own[j] === c).length, 0), flou(s, i, 2));
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = []; rates(s, moves, ev);
    for (const m of moves) if (m.choice) {
      // un guerrier met le temps qu'il faut à la taille de son chantier
      const used = clamp(Math.round(m.ms === undefined ? 12 + 13 * m.choice.size + 16 * r.next() : m.ms / 1000), 1, s.r.cap);
      s.left[m.seat] = Math.max(0, s.left[m.seat]! - used); ev.push({ k: "sable", s: m.seat, n: used }); if (!s.left[m.seat]) ev.push({ k: "sablier-vide", s: m.seat });
    }
    // les plus gros chantiers d'abord ne passent pas devant : c'est la sûreté de la réponse qui compte, puis la vitesse
    const good = moves.filter((m) => m.choice && hit(m)).sort((a, b) => b.strength - a.strength || (a.ms ?? 45_000) - (b.ms ?? 45_000) || a.seat - b.seat);
    for (const m of good) {
      const all = piece(s.carte, m.choice!.at, m.choice!.size, m.choice!.turn)!, free = all.filter((x) => s.own[x] === LIBRE);
      for (const x of free) s.own[x] = s.col[m.seat]!;
      credite(s, [m.seat], 10 * free.length); if (free.length) ev.push({ k: "chantier", s: m.seat, t: free[0]!, n: free.length, x: free.join(",") }); if (free.length < all.length) ev.push({ k: "devance", s: m.seat, t: all.find((x) => !free.includes(x))! });
    }
    const done = s.round >= s.rounds || !s.own.includes(LIBRE) || s.left.every((x) => x <= 0); if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "sabliers" }) };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : libres(s.own), totals(s)), left: [...s.left], full: s.full, cap: s.r.cap, save: s.r.save }),
};
