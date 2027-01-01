/**
 * Le Championnat des créateurs. Un tableau de duels qui dure toute une saison de quatre semaines. Dans une partie,
 * trois tours, trois disciplines : exposé, schéma, problème. À chaque tour, face à un adversaire de son rang, on
 * propose une œuvre entière, puis on a droit à une retouche. L'œuvre la plus juste prend les points, et ils
 * s'ajoutent au tableau de la saison. Plus on est monté haut, plus les questions sont dures.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { dur, lit, mains, podium, stockDe, type Main } from "./etabli";
import { compte, justes, planDe, planView, tient, type Plan, type PlanView } from "./formes";
import { FORMES, palier } from "./listes";
import type { Stock } from "./matiere";

export const ESSAIS = 2;
export const ChampionnatRules = z.object({ tours: z.int().min(2).max(4).default(3), shortTours: z.int().min(1).max(3).default(2), win: z.int().min(1).max(10).default(3), draw: z.int().min(0).max(5).default(1), hard: z.int().min(0).max(4).default(2) });
type R = z.infer<typeof ChampionnatRules>;
type Oeuvre = { cases: number[]; n: number } | null;
type Tour = { plan: Plan; paires: [number, number][]; oeuvres: Oeuvre[]; /** 1 gagné, 0 nul, -1 perdu, null pas joué. */ bilan: (number | null)[] };
export type ChampionnatState = { r: R; variant: string; base: Difficulty; stock: Stock; tours: Tour[]; at: number; essai: number; saison: { no: number; semaine: number; semaines: number }; seats: (Main & { avant: number; points: number; pieces: number; wins: number })[]; over: boolean };
export type ChampionnatChoice = { cases: number[] };
export type ChampionnatView = { saison: { no: number; semaine: number; semaines: number }; tour: number; tours: number; essai: number; plan: PlanView; mienne: { cases: number[]; n: number } | null; rival: number | null; tableau: { points: number; palier: number; forces: (number | null)[] }[]; duels: { tour: number; entre: [number, number]; gagne: number | null }[]; palier: number; avant: number; /** L'œuvre juste du tour d'avant. */ corrige: { plan: PlanView; bon: (string | null)[] } | null };
const bonne = (p: Plan): (string | null)[] => { const cases: (number | null)[] = p.cases.map(() => null); p.cases.forEach((_, c) => { cases[c] = tient(p, cases, c)[0] ?? null; }); return cases.map((x) => (x === null ? null : p.bac[x]!)); };
/** Les mieux classés d'abord, sans revoir un adversaire déjà rencontré si l'on peut. */
function appariement(s: Pick<ChampionnatState, "seats" | "tours">, n: number): [number, number][] {
  const met = (a: number, b: number) => s.tours.some((t) => t.paires.some(([x, y]) => (x === a && y === b) || (x === b && y === a))), left = Array.from({ length: n }, (_, i) => i).sort((a, b) => s.seats[b]!.points - s.seats[a]!.points || s.seats[b]!.pieces - s.seats[a]!.pieces || a - b), out: [number, number][] = [];
  while (left.length > 1) { const a = left.shift()!, k = Math.max(0, left.findIndex((b) => !met(a, b))), b = left.splice(k, 1)[0]!; out.push([a, b]); } return out;
}

export const championnat: Engine<ChampionnatState, ChampionnatChoice, ChampionnatView, R> = {
  rules: ChampionnatRules, variants: ["classique", "sans-retouche"], seats: { min: 2, max: 8, fill: 4 }, by: 2, teams: 0, saison: "points",
  stock: (o) => ({ notions: 4, faits: 3, methodes: Math.min(2, o.seats), pieges: 2 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), n = o.seats.length, k = o.short ? o.rules.shortTours : o.rules.tours, forms = r.shuffle([...FORMES]), seats = mains(o).map((m, i) => ({ ...m, avant: o.saison?.points[i] ?? 0, points: 0, pieces: 0, wins: 0 }));
    const tours = Array.from({ length: k }, (_, t): Tour => ({ plan: planDe(stock, forms[t % forms.length]!, t % stock.notions.length, r), paires: [], oeuvres: Array.from({ length: n }, () => null), bilan: Array.from({ length: n }, () => null) })), s = { seats, tours }; tours[0]!.paires = appariement(s, n);
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, tours, at: 0, essai: 1, saison: { no: o.saison?.no ?? 1, semaine: o.saison?.semaine ?? 1, semaines: o.saison?.semaines ?? 4 }, seats, over: false };
  },
  clock: (s) => { const e = s.variant === "sans-retouche" ? 1 : ESSAIS; return { round: s.at * e + s.essai, rounds: s.tours.length * e }; },
  active: () => true,
  check(s, _i, raw) { const p = s.tours[s.at]!.plan, x = field(raw, "cases"); if (!Array.isArray(x) || x.length !== p.cases.length) throw new RuleError("invalide"); return { cases: x.map((v: unknown) => asIndex(v, p.bac.length)) }; },
  demand: (s, i) => ({ topic: s.stock.notions[s.tours[s.at]!.plan.n]!.topic, difficulty: dur(s.base + Number(palier(s.seats[i]!.avant) >= s.r.hard)) }),
  bot(s, i, r) { const me = s.seats[i]!, p = s.tours[s.at]!.plan, cases: number[] = []; p.cases.forEach((_, c) => { const good = tient(p, [...cases, ...p.cases.slice(c).map(() => null)], c); cases.push(good.length && lit(me, r) ? good[0]! : r.int(0, p.bac.length - 1)); }); return { cases }; },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], t = s.tours[s.at]!, last = s.variant === "sans-retouche" ? 1 : ESSAIS;
    for (const m of moves) {
      const c = m.choice; if (!c) continue; if (!hit(m)) { ev.push({ k: "presentation-ratee", s: m.seat, to: [m.seat] }); continue; }
      const n = compte(justes(t.plan, c.cases)), old = t.oeuvres[m.seat]; if (!old || n >= old.n) t.oeuvres[m.seat] = { cases: c.cases, n }; ev.push({ k: "presente", s: m.seat }, { k: "sonne", s: m.seat, n, to: [m.seat] });
    }
    if (s.essai < last) { s.essai++; return { state: s, events: ev, outcome: null }; }
    for (const [a, b] of t.paires) {
      const x = t.oeuvres[a]?.n ?? 0, y = t.oeuvres[b]?.n ?? 0, w = x === y ? null : x > y ? a : b; s.seats[a]!.pieces += x; s.seats[b]!.pieces += y;
      if (w !== null) { const l = w === a ? b : a; s.seats[w]!.points += s.r.win; s.seats[w]!.wins++; t.bilan[w] = 1; t.bilan[l] = -1; ev.push({ k: "tour-gagne", s: w, o: l, t: s.at }); } else { t.bilan[a] = t.bilan[b] = 0; if (x > 0) { s.seats[a]!.points += s.r.draw; s.seats[b]!.points += s.r.draw; } ev.push({ k: "tour-nul", s: a, o: b, t: s.at }); }
    }
    // un siège sans adversaire garde son œuvre, sans point de duel
    if (s.at + 1 < s.tours.length) { s.at++; s.essai = 1; s.tours[s.at]!.paires = appariement(s, s.seats.length); return { state: s, events: ev, outcome: null }; }
    s.over = true; const pts = s.seats.map((x) => x.points); s.seats.forEach((x, i) => { if (palier(x.avant + x.points) > palier(x.avant)) ev.push({ k: "palier", s: i, n: palier(x.avant + x.points) }); });
    const o = podium(pts.map((p, i) => (p > 0 ? p * 100 + s.seats[i]!.pieces : 0)), "tableau-monte", "tableau-calme", (i, k) => 1 + Number(s.seats[i]!.wins === s.tours.length) + Number(k === 1)); return { state: s, events: ev, outcome: { ...o, results: o.results.map((x) => ({ ...x, score: pts[x.seat]! })) } };
  },
  view(s, seat) {
    const t = s.tours[s.at]!, me = seat === null ? null : s.seats[seat]!, pair = seat === null ? null : t.paires.find((p) => p.includes(seat)), prevT = s.over ? t : s.at > 0 && s.essai === 1 ? s.tours[s.at - 1]! : null, mine = seat === null ? null : t.oeuvres[seat] ?? null;
    return {
      saison: { ...s.saison }, tour: s.at + 1, tours: s.tours.length, essai: s.essai, plan: planView(s.stock, t.plan), mienne: clone(mine), rival: pair ? pair.find((x) => x !== seat)! : null, palier: palier(me?.avant ?? 0), avant: me?.avant ?? 0,
      tableau: s.seats.map((x, i) => ({ points: x.points, palier: palier(x.avant), forces: s.tours.map((y) => y.bilan[i]!) })), duels: s.tours.flatMap((y, k) => y.paires.map(([a, b]) => ({ tour: k + 1, entre: [a, b] as [number, number], gagne: y.bilan[a] === 1 ? a : y.bilan[b] === 1 ? b : null }))),
      corrige: prevT && { plan: planView(s.stock, prevT.plan), bon: bonne(prevT.plan) },
    };
  },
};
