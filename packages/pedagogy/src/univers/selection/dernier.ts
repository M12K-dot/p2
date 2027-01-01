/**
 * Dernier Ego (ligue). La finale de la saison : cinq manches, cinq règles, une couronne chacune.
 *
 * Le sprint : on choisit son allure, le plus loin gagne. Les briques : cinq valeurs, et deux
 * personnes justes sur la même brique se la font tomber des mains. Le duel : on désigne quelqu'un,
 * et on lui prend une flamme si l'on réussit et qu'il rate. Le silence : aucun indice, seules les
 * réponses parfaites comptent. Le dernier tir vaut double : on choisit la hauteur de sa cible.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { between, rankBy, stars } from "./commun";

export const HEATS = ["sprint", "briques", "duel", "silence", "tir"] as const;
export type Heat = (typeof HEATS)[number];
export const DernierRules = z.object({ each: z.int().min(1).max(4).default(2), shortEach: z.int().min(1).max(3).default(1), lastWorth: z.int().min(1).max(5).default(2), bricks: z.int().min(3).max(7).default(5) });
type R = z.infer<typeof DernierRules>;
type Player = { heat: number; crowns: number; flames: number; right: number; won: Heat[] };
export type DernierState = { r: R; variant: string; base: Difficulty; order: Heat[]; at: number; turn: number; turns: number; pool: Topic[]; topics: Topic[]; players: Player[] };
export type DernierChoice = { allure: number } | { brique: number } | { sur: number } | { voie: number } | { cible: number };
export type DernierView = {
  heat: Heat; order: Heat[]; at: number; turn: number; turns: number; worth: number; bricks: number; topics: { topic: string; subject: string }[]; players: { heat: number; crowns: number; flames: number; won: Heat[] }[]; rivals: number[];
};
const worth = (s: DernierState) => (s.at === s.order.length - 1 ? s.r.lastWorth : 1);
const now = (s: DernierState) => s.order[s.at]!;
const deal = (s: DernierState, r: Rng) => { const t = r.shuffle(s.pool); s.topics = [0, 1].map((k) => t[k % t.length]!); };

export const dernier: Engine<DernierState, DernierChoice, DernierView, R> = {
  rules: DernierRules, variants: ["classique", "melangees"], seats: { min: 2, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), s: DernierState = { r: o.rules, variant: o.variant, base: o.difficulty, order: [...(o.variant === "melangees" ? r.shuffle(HEATS.slice(0, 4)) : HEATS.slice(0, 4)), "tir"], at: 0, turn: 1, turns: o.short ? o.rules.shortEach : o.rules.each, pool: drawTopics(o.topics, Math.min(12, Math.max(2, o.topics.length)), r), topics: [], players: o.seats.map(() => ({ heat: 0, crowns: 0, flames: 0, right: 0, won: [] })) };
    deal(s, r); return s;
  },
  clock: (s) => ({ round: s.at * s.turns + s.turn, rounds: s.order.length * s.turns }),
  active: () => true,
  check(s, i, raw) {
    const h = now(s);
    if (h === "sprint") return { allure: between(raw, "allure", 1, 3) };
    if (h === "briques") return { brique: between(raw, "brique", 1, s.r.bricks) };
    if (h === "duel") { const on = asIndex(field(raw, "sur"), s.players.length); if (on === i) throw new RuleError("soi-meme"); return { sur: on }; }
    if (h === "silence") return { voie: between(raw, "voie", 0, 1) };
    return { cible: between(raw, "cible", 1, 3) };
  },
  demand(s, _i, c) {
    const t = s.topics[0]!.id;
    if ("allure" in c) return { topic: t, difficulty: c.allure as Difficulty }; if ("cible" in c) return { topic: t, difficulty: c.cible as Difficulty };
    if ("brique" in c) return { topic: t, difficulty: levelOf(s.base + (c.brique > s.r.bricks * 0.7 ? 1 : 0)) };
    return { topic: s.topics["voie" in c ? c.voie : 0]!.id, difficulty: s.base };
  },
  bot(s, i, r) {
    const h = now(s);
    if (h === "sprint") return { allure: r.int(1, 3) }; if (h === "briques") return { brique: r.int(1, s.r.bricks) }; if (h === "silence") return { voie: r.int(0, 1) }; if (h === "tir") return { cible: r.next() < 0.25 ? 1 : r.int(2, 3) };
    const foes = s.players.flatMap((_, k) => (k === i ? [] : [k])), lead = [...foes].sort((a, b) => s.players[b]!.crowns - s.players[a]!.crowns)[0]!; return { sur: r.next() < 0.45 ? lead : r.pick(foes) };
  },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], h = now(s), good = (i: number) => { const m = moves.find((x) => x.seat === i); return !!m?.choice && hit(m); };
    const taken = new Map<number, number>(); if (h === "briques") for (const m of moves) if (m.choice && "brique" in m.choice && hit(m)) taken.set(m.choice.brique, (taken.get(m.choice.brique) ?? 0) + 1);
    for (const m of moves) {
      const p = s.players[m.seat]!, c = m.choice; if (!c) continue; const ok = hit(m); if (ok) p.right++;
      if ("allure" in c) { if (ok) { p.heat += c.allure; ev.push({ k: "court", s: m.seat, n: c.allure }); } else ev.push({ k: "rate", s: m.seat }); }
      if ("cible" in c) { if (ok) { p.heat += c.cible; ev.push({ k: "vise", s: m.seat, n: c.cible }); } else ev.push({ k: "rate", s: m.seat }); }
      if ("brique" in c) { if (!ok) ev.push({ k: "rate", s: m.seat }); else if (taken.get(c.brique)! > 1) ev.push({ k: "se-genent", s: m.seat, n: c.brique }); else { p.heat += c.brique; ev.push({ k: "brique", s: m.seat, n: c.brique }); } }
      if ("sur" in c) { if (!ok) ev.push({ k: "rate", s: m.seat }); else if (good(c.sur)) { p.heat += 1; ev.push({ k: "tenu", s: m.seat, o: c.sur, n: 1 }); } else { p.heat += 3; ev.push({ k: "prend", s: m.seat, o: c.sur, n: 3 }); } }
      // le silence ne pardonne rien : une réponse entière, sans indice
      if ("voie" in c) { if (m.score >= 0.999 && m.strength >= 0.999) { p.heat += 2; ev.push({ k: "parfait", s: m.seat, n: 2 }); } else ev.push({ k: ok ? "pas-parfait" : "rate", s: m.seat }); }
    }
    if (s.turn < s.turns) { s.turn++; deal(s, r); return { state: s, events: ev, outcome: null }; }
    const top = Math.max(...s.players.map((p) => p.heat)), w = worth(s); s.players.forEach((p, i) => { p.flames += p.heat; if (top > 0 && p.heat === top) { p.crowns += w; p.won.push(h); ev.push({ k: "couronne", s: i, n: w, x: h }); } }); if (top === 0) ev.push({ k: "personne", x: h });
    if (s.at >= s.order.length - 1) return { state: s, events: ev, outcome: end(s) };
    s.at++; s.turn = 1; for (const p of s.players) p.heat = 0; deal(s, r); ev.push({ k: "manche", n: s.at + 1, x: now(s) });
    return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ heat: now(s), order: [...s.order], at: s.at, turn: s.turn, turns: s.turns, worth: worth(s), bricks: s.r.bricks, topics: s.topics.slice(0, now(s) === "silence" ? 2 : 1).map((t) => ({ topic: t.label, subject: t.subject })), players: s.players.map((p) => ({ heat: p.heat, crowns: p.crowns, flames: p.flames, won: [...p.won] })), rivals: seat !== null && now(s) === "duel" ? s.players.flatMap((_, k) => (k === seat ? [] : [k])) : [] }),
};

function end(s: DernierState): Outcome {
  const ranks = rankBy(s.players.map((p) => [p.crowns, p.flames, p.right])), won = (i: number) => ranks[i] === 1 && s.players[i]!.right > 0;
  return { won: s.players.some((_, i) => won(i)), reason: "derniere-manche", results: s.players.map((p, i) => ({ seat: i, won: won(i), rank: ranks[i]!, score: p.crowns * 12 + p.flames + p.right, stars: stars(won(i), p.won.includes("tir"), p.won.length >= 3) })) };
}
