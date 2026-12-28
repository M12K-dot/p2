/**
 * Sélection des 100 (ligue, chacun son mur). Cent cibles, un nombre de tirs compté.
 *
 * On choisit où viser et quel tir tenter : placé (facile, neuf cibles), frappé (moyen, un rond),
 * canon (difficile, un grand rond). Trois réussites de suite et le ballon s'enflamme : le tir
 * suivant est plus large. Un tir raté ne touche que la cible visée. Les cibles sans appui tombent
 * d'un étage : le mur se tasse, et le dernier coin se vise aussi bien que le premier. Cent cibles à terre : on passe
 * au niveau suivant, avec un mur neuf, et les tirs qui restent rapportent des étoiles.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { asIndex, clone, field, hit, type Engine, type Ev, type Outcome } from "../moteur";
import { between, rankBy, stars } from "./commun";
import { SIDE, WALL, reach, type Shot } from "./mur";

export const CentRules = z.object({
  rounds: z.int().min(5).max(14).default(10), shortRounds: z.int().min(4).max(10).default(8), /** Cibles déjà tombées dans une partie courte. */ head: z.int().min(0).max(60).default(24),
  streak: z.int().min(2).max(5).default(3), armoured: z.int().min(0).max(60).default(14), extra: z.int().min(5).max(100).default(25),
});
type R = z.infer<typeof CentRules>;
type Player = { /** Un signe par cible : 0 tombée, 1 debout, 2 blindée. */ wall: string; down: number; level: number; run: number; hot: boolean; right: number; doneAt: number };
export type CentState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; players: Player[] };
export type CentChoice = { at: number; tir: Shot };
export type CentView = { round: number; rounds: number; wall: string | null; hot: boolean; run: number; streak: number; players: { down: number; level: number; hot: boolean }[] };

const fresh = (variant: string, base: Difficulty, armoured: number, r: Rng) => { const w = Array.from({ length: WALL }, () => "1"), n = (variant === "blinde" ? armoured : 0) + 8 * (base - 1); for (const c of r.shuffle(w.map((_, i) => i)).slice(0, n)) w[c] = "2"; return w.join(""); };
/** Le mur se tasse : dans chaque colonne, ce qui reste descend. */
export const settle = (w: string) => { const out = Array.from({ length: WALL }, () => "0"); for (let x = 0; x < SIDE; x++) { let y = SIDE - 1; for (let k = SIDE - 1; k >= 0; k--) { const c = w[k * SIDE + x]!; if (c !== "0") out[y-- * SIDE + x] = c; } } return out.join(""); };
/** Dans « mur mouvant », chaque rangée glisse d'une case, une sur deux dans chaque sens. */
const slide = (w: string) => Array.from({ length: SIDE }, (_, y) => { const row = w.slice(y * SIDE, (y + 1) * SIDE); return y % 2 ? row.slice(1) + row[0] : row[SIDE - 1] + row.slice(0, SIDE - 1); }).join("");

export const cent: Engine<CentState, CentChoice, CentView, R> = {
  rules: CentRules, variants: ["classique", "mouvant", "blinde"], seats: { min: 1, max: 40, fill: 6 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed);
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, players: o.seats.map(() => {
      const w = [...fresh(o.variant, o.difficulty, o.rules.armoured, r)]; let down = 0;
      if (o.short) for (const c of r.shuffle(w.map((_, i) => i)).slice(0, o.rules.head)) { w[c] = "0"; down++; }
      return { wall: settle(w.join("")), down, level: 1, run: 0, hot: false, right: 0, doneAt: 0 };
    }) };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check: (_s, _i, raw) => ({ at: asIndex(field(raw, "at"), WALL), tir: between(raw, "tir", 0, 2) as Shot }),
  demand: (_s, _i, c) => ({ topic: null, difficulty: (c.tir + 1) as Difficulty }),
  bot(s, i, r) {
    const p = s.players[i]!, tir = (r.next() < 0.3 ? 0 : r.next() < 0.7 ? 1 : 2) as Shot, gain = (at: number) => reach(at, tir, p.hot).filter((c) => p.wall[c] !== "0").length;
    // il vise bien, sans être parfait : le meilleur de douze essais
    return { at: Array.from({ length: 12 }, () => r.int(0, WALL - 1)).sort((a, b) => gain(b) - gain(a))[0]!, tir };
  },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const p = s.players[m.seat]!, c = m.choice; if (!c) { p.run = 0; p.hot = false; continue; }
      // raté : le ballon ne part pas, aucune cible ne bouge
      const good = hit(m), w = [...p.wall], area = good ? reach(c.at, c.tir, p.hot) : []; let n = 0;
      for (const x of area) if (w[x] === "2") w[x] = "1"; else if (w[x] === "1") { w[x] = "0"; n++; }
      ev.push({ k: good ? (p.hot ? "enflamme" : "tir") : "tir-rate", s: m.seat, t: c.at, n, x: String(c.tir) });
      if (good) { p.right++; p.run++; } else p.run = 0;
      p.hot = good && p.run % s.r.streak === 0; if (p.hot) ev.push({ k: "feu", s: m.seat });
      p.wall = settle(w.join("")); p.down += n;
      if (!p.wall.includes("1") && !p.wall.includes("2")) { p.level++; if (!p.doneAt) p.doneAt = s.round; p.wall = fresh(s.variant, s.base, s.r.armoured, r); ev.push({ k: "niveau", s: m.seat, n: p.level }); }
      else if (s.variant === "mouvant") p.wall = settle(slide(p.wall));
    }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.players[seat]!;
    return { round: s.round, rounds: s.rounds, wall: me?.wall ?? null, hot: me?.hot ?? false, run: me ? me.run % s.r.streak : 0, streak: s.r.streak, players: s.players.map((p) => ({ down: p.level > 1 ? WALL : p.down, level: p.level, hot: p.hot })) };
  },
};

function end(s: CentState): Outcome {
  const won = (p: Player) => p.level > 1, ranks = rankBy(s.players.map((p) => [p.down]));
  return { won: s.players.some(won), reason: s.players.some(won) ? "mur-rase" : "mur-debout", results: s.players.map((p, i) => ({ seat: i, won: won(p), rank: ranks[i]!, score: p.down, stars: stars(won(p), p.doneAt < s.rounds, p.down >= WALL + s.r.extra) })) };
}
