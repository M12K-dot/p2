/**
 * La Catastrophe (défense, coopératif). La nature annonce son coup, la ville se prépare.
 *
 * Huit bâtiments sur deux rangées. Chaque manche montre ce qui va frapper maintenant et ce qui
 * frappera ensuite. On protège, et la protection encaisse avant le mur ; on répare ; ou l'on met
 * les gens à l'abri, et le bâtiment peut tomber sans que la ville y perde autant. Chaque
 * catastrophe avance à sa façon : la tempête balaie les colonnes, l'eau monte par le bas, le feu
 * gagne les voisins, la terre secoue plus fort ce qui est déjà fendu.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, equipe, place, r2, share, type Place } from "./commun";

export const CatastropheRules = z.object({
  rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), limit: z.int().min(2).max(16).default(7), shortLimit: z.int().min(2).max(16).default(5),
  walls: z.int().min(2).max(6).default(3), guard: z.number().min(0.4).max(4).default(1.3), repair: z.number().min(0.4).max(3).default(1), violence: z.number().min(0.3).max(3).default(1),
});
type R = z.infer<typeof CatastropheRules>;
/** marché, ateliers, école, moulin en haut ; maisons, four, puits, hôpital en bas. */
export const VALEURS = [2, 2, 3, 2, 3, 2, 2, 4] as const;
const COLS = 4;
/** Chaque catastrophe a sa force, pour que toutes demandent le même effort. */
const FORCE: Record<string, number> = { tempete: 1.3, inondation: 1.4, incendie: 1, seisme: 1.16 };
type Building = { topic: Topic; hp: number; shield: number; empty: boolean };
export type CatastropheState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; town: Building[]; /** Coup de cette manche, puis de la suivante. */ now: number[]; next: number[]; seed: number; lost: number; /** Effectif pour le partage. */ crew: number; agents: { given: number; right: number }[] };
export type CatastropheChoice = { proteger: number } | { reparer: number } | { evacuer: number };
export type CatastropheView = {
  round: number; rounds: number; kind: string; limit: number; lost: number; walls: number; guard: number;
  town: (Place & { hp: number; shield: number; empty: boolean; worth: number; now: number; next: number | null })[]; agents: { given: number }[];
};
const limit = (s: { r: R; rounds: number }) => (s.rounds <= s.r.shortRounds && s.r.shortRounds < s.r.rounds ? s.r.shortLimit : s.r.limit);
const near = (b: number) => { const c = b % COLS; return [...(c ? [b - 1] : []), ...(c < COLS - 1 ? [b + 1] : []), (b + COLS) % 8]; };
/** Ce qui frappera à la manche donnée, sachant l'état de la ville. */
function strike(s: CatastropheState, round: number): number[] {
  const r = new Rng(s.seed * 31 + round * 977), v = s.r.violence * FORCE[s.variant]!, up = (b: number) => s.town[b]!.hp > 0, grow = 1 + (round / s.rounds) * 0.6;
  switch (s.variant) {
    // une colonne, puis la suivante ; aux bouts, le vent repart dans l'autre sens
    case "tempete": { const lap = (COLS - 1) * 2, x = round % lap, col = x < COLS ? x : lap - x; return s.town.map((_, b) => (up(b) && b % COLS === col ? r2(1.5 * v * grow) : 0)); }
    // la rangée du bas d'abord, puis tout, puis une décrue
    case "inondation": { const u = round / s.rounds, high = u > 0.45 && u < 0.9; return s.town.map((_, b) => (up(b) ? (b >= COLS ? r2((u < 0.9 ? 0.55 : 0.3) * v * grow) : high ? r2(0.45 * v * grow) : 0) : 0)); }
    // chaque foyer continue de brûler tant qu'il n'est pas protégé, et une braise saute chez un voisin
    case "incendie": {
      const lit = round <= 1 ? [r.int(0, 7)] : s.town.flatMap((x, b) => (up(b) && (s.now[b]! > 0 || x.hp < s.r.walls) && x.shield < 0.5 && s.now[b]! > 0 ? [b] : [])), jump = lit.flatMap((b) => { const n = near(b).filter(up); return n.length ? [r.pick(n)] : []; }).slice(0, 2), fresh = lit.length ? [] : [r.pick(s.town.flatMap((_, b) => (up(b) ? [b] : [0])))];
      return s.town.map((_, b) => (up(b) ? (lit.includes(b) || fresh.includes(b) ? r2(1.2 * v * grow) : jump.includes(b) ? r2(0.8 * v * grow) : 0) : 0));
    }
    // trois secousses, plus fortes là où c'est déjà fendu
    default: { const at = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter(up)).slice(0, 3); return s.town.map((x, b) => (at.includes(b) ? r2((x.hp < s.r.walls ? 1.3 : 0.85) * v * grow) : 0)); }
  }
}

export const catastrophe: Engine<CatastropheState, CatastropheChoice, CatastropheView, R> = {
  rules: CatastropheRules, variants: ["tempete", "inondation", "incendie", "seisme"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), topics = drawTopics(o.topics, 8, r), s: CatastropheState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, town: topics.map((topic) => ({ topic, hp: o.rules.walls, shield: 0, empty: false })), now: [], next: [], seed: r.int(1, 1e6), lost: 0, crew: equipe(o.seats), agents: o.seats.map(() => ({ given: 0, right: 0 })) };
    s.now = strike(s, 1); s.next = strike(s, 2); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, _i, raw) {
    const k = (["proteger", "reparer", "evacuer"] as const).find((x) => field(raw, x) !== undefined); if (!k) throw new RuleError("invalide");
    const b = asIndex(field(raw, k), 8), x = s.town[b]!; if (x.hp <= 0) throw new RuleError("batiment-tombe"); if (k === "reparer" && x.hp >= s.r.walls) throw new RuleError("deja-intact"); if (k === "evacuer" && x.empty) throw new RuleError("deja-vide");
    return { [k]: b } as CatastropheChoice;
  },
  demand: (s, _i, c) => { const b = Object.values(c)[0] as number; return { topic: s.town[b]!.topic.id, difficulty: levelOf(s.base - ("evacuer" in c ? 1 : 0)) }; },
  bot(s, _i, r) {
    const up = [0, 1, 2, 3, 4, 5, 6, 7].filter((b) => s.town[b]!.hp > 0); if (!up.length) return { proteger: 0 };
    // le plus menacé d'abord, sans que tout le monde coure au même endroit
    const risk = (b: number) => { const x = s.town[b]!, blow = s.now[b]! + s.next[b]! * 0.4 - x.shield; return Math.max(0, blow) * VALEURS[b]! * (x.hp - blow <= 0 ? 2 : 1) * (x.empty ? 0.5 : 1); }, w = up.map((b) => 0.15 + risk(b)); let x = r.next() * sum(w), at = up[0]!;
    for (let k = 0; k < up.length; k++) if ((x -= w[k]!) < 0) { at = up[k]!; break; }
    const t = s.town[at]!; if (t.hp < s.r.walls && s.now[at]! <= t.shield && r.next() < 0.7) return { reparer: at };
    if (!t.empty && t.hp - s.now[at]! <= 0 && r.next() < 0.3) return { evacuer: at };
    return { proteger: at };
  },
  shares: () => true,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], k = share(s.crew);
    for (const m of moves) {
      const c = m.choice, a = s.agents[m.seat]!; if (!c) continue; const b = Object.values(c)[0] as number, x = s.town[b]!, ok = hit(m); if (!ok) { ev.push({ k: "geste-rate", s: m.seat, t: b }); continue; } a.right++;
      if ("proteger" in c) { x.shield = r2(Math.min(4, x.shield + s.r.guard * m.strength * k)); a.given += s.now[b]! > 0 ? 6 : 4; ev.push({ k: "protege", s: m.seat, t: b }); }
      else if ("reparer" in c) { x.hp = Math.min(s.r.walls, r2(x.hp + s.r.repair * m.strength * k)); a.given += 5; ev.push({ k: "repare", s: m.seat, t: b }); }
      else { x.empty = true; a.given += 5; ev.push({ k: "abrite", s: m.seat, t: b }); }
    }
    ev.push({ k: "frappe", x: s.variant });
    s.town.forEach((x, b) => {
      const blow = s.now[b]!; if (!blow || x.hp <= 0) return; const held = Math.min(x.shield, blow), left = r2(blow - held); x.shield = r2(x.shield - held);
      if (left < 0.05) { ev.push({ k: "tient", t: b }); return; }
      x.hp = Math.max(0, r2(x.hp - left)); if (x.hp < 0.05) { x.hp = 0; x.shield = 0; const loss = x.empty ? VALEURS[b]! / 2 : VALEURS[b]!; s.lost += loss; ev.push({ k: "tombe", t: b, n: loss }); } else ev.push({ k: "fend", t: b, n: left });
    });
    const dead = s.lost >= limit(s); if (dead || s.round >= s.rounds) return { state: s, events: ev, outcome: end(s, !dead) };
    // le feu dépend de ce qu'on vient d'éteindre : son prochain pas se calcule ici
    s.round++; const was = s.now; s.now = s.variant === "incendie" ? strike({ ...s, now: was }, s.round) : s.next.map((x, b) => (s.town[b]!.hp > 0 ? x : 0)); s.next = s.round < s.rounds ? strike(s, s.round + 1) : s.town.map(() => 0);
    return { state: s, events: ev, outcome: null };
  },
  view(s) {
    return { round: s.round, rounds: s.rounds, kind: s.variant, limit: limit(s), lost: s.lost, walls: s.r.walls, guard: r2(s.r.guard * share(s.crew)), town: s.town.map((x, b) => ({ ...place(x.topic), hp: x.hp, shield: x.shield, empty: x.empty, worth: VALEURS[b]!, now: s.now[b]!, next: s.variant === "incendie" ? null : s.next[b]! })), agents: s.agents.map((a) => ({ given: a.given })) };
  },
};
function end(s: CatastropheState, won: boolean) { return bilan({ reason: won ? "ville-debout" : "ville-tombee", scores: s.agents.map((a) => a.given), won: () => won, more: (i) => Number(s.lost <= 2) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => s.round >= s.rounds * 0.7 && s.agents[i]!.right > 0 }); }
