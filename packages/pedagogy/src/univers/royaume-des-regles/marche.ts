/**
 * Le Marché des règles. Une règle achetée ne change pas ta partie : elle change la manche de tout le monde.
 *
 * Chaque manche a deux temps. Au marché, on achète une règle à son prix affiché, ou rien. Puis on joue sous
 * toutes les règles vendues. Les écus servent à la fois à acheter et à gagner ; une règle qui profite aux
 * autres verse à son acheteur une redevance, s'il a réussi la manche lui aussi. Une règle dont personne ne veut baisse de prix.
 */
import { RuleError, clone, drawTopics, levelOf, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, mode, nombre, oui, sujet, tiers, z, type Base, type Sujet } from "./commun";
import { ETALS, type Etal } from "./listes";

const Rules = z.object({ manches: z.int().min(1).max(9).default(6), shortManches: z.int().min(1).max(6).default(4), bourse: z.int().min(0).max(30).default(6), doux: z.int().min(1).max(10).default(3), ardu: z.int().min(1).max(15).default(5), cagnotte: z.int().min(2).max(24).default(8), redevance: z.int().min(0).max(5).default(1) });
type R = z.infer<typeof Rules>;
type Lot = { x: Etal; /** Sujet visé par « matiere ». */ t: number; prix: number };
export type MarcheState = Base & { r: R; topics: Topic[]; etal: Lot[]; lois: (Lot & { par: number[] })[]; ecus: number[]; suite: number[] };
export type MarcheChoice = { achat: number | null } | { t: number; dur: boolean };
export type MarcheView = { marche: boolean; manche: number; manches: number; etal: Lot[]; lois: (Lot & { par: number[] })[]; ecus: number[]; suite: number; sujets: Sujet[]; /** Écus d'une question simple, d'une dure, et de la cagnotte. */ valeurs: [number, number, number] };
const marche = (s: MarcheState) => s.round % 2 === 1, manche = (s: MarcheState) => Math.floor((s.round - 1) / 2);
const sujets = (s: MarcheState) => [0, 1, 2].map((k) => s.topics[(manche(s) * 3 + k) % s.topics.length]!);
const ETAL = 4;
const lot = (x: Etal, r: Rng): Lot => ({ x, t: r.int(0, 2), prix: r.int(2, 4) });

export const marcheRegles = mode<MarcheState, MarcheChoice, MarcheView, R>({
  rules: Rules, variants: ["classique", "foire"], seats: { min: 1, max: 24, fill: 4 },
  setup: (o, r, b) => ({ ...b, r: o.rules, rounds: 2 * (o.short ? o.rules.shortManches : o.rules.manches), topics: drawTopics(o.topics, Math.max(3, Math.min(9, o.topics.length)), r), etal: r.shuffle(ETALS).slice(0, ETAL).map((x) => lot(x, r)), lois: [], ecus: o.seats.map(() => o.rules.bourse), suite: o.seats.map(() => 0) }),
  quiz: (s) => !marche(s),
  check(s, i, raw) {
    if (!marche(s)) return { t: nombre(raw, "t", 0, 2), dur: oui(raw, "dur") };
    if (typeof raw === "object" && raw !== null && (raw as { achat?: unknown }).achat === null) return { achat: null };
    const achat = nombre(raw, "achat", 0, s.etal.length - 1); if (s.etal[achat]!.prix > s.ecus[i]!) throw new RuleError("regle-trop-chere"); return { achat };
  },
  demand: (s, _i, c) => ("t" in c ? { topic: sujets(s)[c.t]!.id, difficulty: levelOf(s.base + Number(c.dur)) } : null),
  bot(s, i, r) {
    if (marche(s)) {
      const last = s.ecus[i] === Math.min(...s.ecus), worth: Record<Etal, number> = { ardu: s.ia[i]! * 5, doux: 2, dernier: last ? 4 : 0, matiere: 3, cagnotte: 3, elan: s.suite[i]! ? 3 : 0.5, seul: 2.2, ensemble: 1.8 };
      const best = s.etal.map((l, k) => ({ k, v: worth[l.x] * s.ia[i]! - l.prix + r.next() * 2.4, ok: l.prix <= s.ecus[i]! })).filter((x) => x.ok).sort((a, b) => b.v - a.v)[0]; return { achat: best && best.v > 0.4 ? best.k : null };
    }
    const m = s.lois.find((l) => l.x === "matiere"), dur = s.lois.some((l) => l.x === "ardu"), doux = s.lois.some((l) => l.x === "doux"); return { t: m && r.next() < 0.8 ? m.t : r.int(0, 2), dur: dur ? r.next() < 0.85 : doux ? false : r.next() < s.ia[i]! - 0.2 };
  },
  play(s, coups, r, ev, last) {
    if (marche(s)) {
      s.lois = [];
      s.etal.forEach((l, k) => { const par = coups.filter((x) => (x.c as { achat: number | null }).achat === k).map((x) => x.seat); if (!par.length) return; const part = Math.ceil(l.prix / par.length); for (const i of par) s.ecus[i]! -= part; s.lois.push({ ...l, par }); ev.push({ k: "vendu", s: par[0]!, t: l.t, n: part, x: l.x, o: par.length }); });
      // ce qui reste sur l'étal baisse d'un écu, ce qui est vendu est remplacé
      const restent = s.etal.filter((_, k) => !coups.some((x) => (x.c as { achat: number | null }).achat === k)).map((l) => ({ ...l, prix: Math.max(1, l.prix - 1) })), neufs = r.shuffle(ETALS.filter((x) => !restent.some((l) => l.x === x))).slice(0, ETAL - restent.length).map((x) => lot(x, r));
      s.etal = [...restent, ...neufs];
      if (s.variant === "foire") { const x = r.pick(ETALS.filter((e) => !s.lois.some((l) => l.x === e))); s.lois.push({ x, t: r.int(0, 2), prix: 0, par: [] }); ev.push({ k: "offert", x }); }
      return null;
    }
    const won = new Set(coups.map((x) => x.seat)), low = Math.min(...s.ecus), before = [...s.ecus];
    for (const { seat, c } of coups) {
      const x = c as { t: number; dur: boolean }; let p = x.dur ? s.r.ardu : s.r.doux; const mates = coups.filter((y) => y.seat !== seat && (y.c as { t: number }).t === x.t).length;
      for (const l of s.lois) {
        const plus = l.x === "ardu" ? (x.dur ? s.r.ardu : 0) : l.x === "doux" ? (x.dur ? 0 : 2) : l.x === "dernier" ? (before[seat] === low ? p : 0) : l.x === "matiere" ? (x.t === l.t ? 3 : 0) : l.x === "cagnotte" ? Math.floor(s.r.cagnotte / won.size) : l.x === "elan" ? (s.suite[seat] ? 3 : 0) : l.x === "seul" ? (mates ? 0 : 4) : mates ? 3 : 0;
        if (!plus) continue; p += plus; for (const o of l.par) if (o !== seat && won.has(o)) { s.ecus[o]! += s.r.redevance; ev.push({ k: "redevance", s: o, o: seat, n: s.r.redevance, x: l.x }); }
      }
      s.ecus[seat]! += p; ev.push({ k: "gagne", s: seat, n: p, t: x.t });
    }
    s.suite = s.suite.map((x, i) => (won.has(i) ? x + 1 : 0));
    return last ? bilan(s, { reason: "marche-ferme", won: (i) => s.bien[i]! > 0 && tiers(s.ecus)(i), scores: s.ecus }) : null;
  },
  view: (s, i) => ({ marche: marche(s), manche: manche(s) + 1, manches: s.rounds / 2, etal: clone(s.etal), lois: marche(s) && !s.over ? [] : clone(s.lois), ecus: [...s.ecus], suite: i === null ? 0 : s.suite[i]!, sujets: sujets(s).map(sujet), valeurs: [s.r.doux, s.r.ardu, s.r.cagnotte] }),
});
