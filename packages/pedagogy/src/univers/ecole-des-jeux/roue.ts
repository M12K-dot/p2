/**
 * La Roue des Contraintes. La roue ne donne jamais de points : elle impose des situations, les mêmes à tous.
 *
 * À chaque manche, trois contraintes sortent. Chacun choisit celle qu'il accepte et l'énergie qu'il y met,
 * sur une réserve qui doit durer toute la partie. L'épreuve décide ensuite. Bien jouer, c'est lire ses forces,
 * sa réserve et ce que feront les autres.
 */
import { RuleError, clamp, drawTopics, hit, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { trait } from "./adversaires";
import { bilan, mode, nombre, plus, range, sujet, z, type Base, type Sujet } from "./commun";
import { CONTRAINTES, type Contrainte } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(4).max(14).default(8), shortRounds: z.int().min(3).max(8).default(5), energie: z.int().min(3).max(30).default(9), base: z.int().min(4).max(40).default(10), effort: z.number().min(0).max(2).default(0.4), sablier: z.int().min(20).max(180).default(75),
  exigence: z.number().min(1).max(3).default(1.6), filet: z.number().min(1).max(3).default(1.5), indice: z.number().min(1).max(3).default(1.25), discipline: z.number().min(1).max(3).default(1.35), temps: z.number().min(1).max(3).default(1.4), handicap: z.number().min(1).max(3).default(1.5),
});
type R = z.infer<typeof Rules>;
type S = Base & { r: R; tirage: number[]; sujets: Topic[]; impose: Topic[]; energie: number[]; score: number[]; serie: number[] };
export type RoueChoice = { secteur: number; effort: number };
export type RoueView = { round: number; rounds: number; tirage: Contrainte[]; sujet: Sujet; impose: Sujet; energieMax: number; sablier: number; base: number; moi: { energie: number; rang: number } | null; joueurs: { score: number; energie: number; serie: number }[]; facteur: number[] };
const spin = (r: Rng) => r.shuffle(range(CONTRAINTES.length)).slice(0, 3);
const place = (s: S, i: number) => 1 + s.score.filter((x) => x > s.score[i]!).length;
const cout = (c: Contrainte, effort: number) => (c === "penurie" ? 2 : 1) * effort;
const facteurHandicap = (s: S, i: number) => { const n = s.score.length; return n < 2 ? 1.2 : 0.85 + ((s.r.handicap - 0.85) * (place(s, i) - 1)) / (n - 1); };
const facteur = (s: S, c: Contrainte, i: number | null): number => ({ discipline: s.r.discipline, exigence: s.r.exigence, filet: s.r.filet, indice: s.r.indice, inverse: 1, penurie: 1.15, handicap: i === null ? 1 : facteurHandicap(s, i), sablier: s.r.temps })[c];

export const roue = mode<S, RoueChoice, RoueView, R>({
  rules: Rules, variants: ["classique", "tempete"], seats: { min: 1, max: 12, fill: 4 }, tunable: ["rounds", "shortRounds", "energie", "sablier", "niveau"],
  setup(o, r, base) { const rounds = o.short ? o.rules.shortRounds : o.rules.rounds; return { ...base, rounds, r: o.rules, tirage: spin(r), sujets: drawTopics(o.topics, rounds, r), impose: drawTopics(o.topics, rounds, r), energie: o.seats.map(() => o.rules.energie), score: o.seats.map(() => 0), serie: o.seats.map(() => 0) }; },
  check(s, i, raw) { const secteur = nombre(raw, "secteur", 0, 2), effort = nombre(raw, "effort", 0, 3); if (cout(CONTRAINTES[s.tirage[secteur]!]!, effort) > s.energie[i]!) throw new RuleError("sans-energie"); return { secteur, effort }; },
  demand(s, _i, c) { const k = CONTRAINTES[s.tirage[c.secteur]!]!, hard = s.variant === "tempete" ? 1 : 0; return { topic: (k === "discipline" ? s.impose : s.sujets)[s.round - 1]!.id, difficulty: plus(s.base, (k === "exigence" ? 1 : 0) + (s.round > s.rounds / 2 ? hard : 0)) }; },
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, a = t.esprit.a, left = v.rounds - v.round + 1;
    const worth = v.tirage.map((c, i) => { const p = clamp(a - (c === "exigence" ? 0.1 : c === "indice" ? 0.04 : c === "sablier" ? 0.08 : 0), 0.05, 0.97); return p * v.facteur[i]! - (c === "filet" ? (1 - p) * (1.2 - k.audace * 0.5) : 0) + (t.r.next() - 0.5) * (0.15 + (3 - t.esprit.n) * 0.1); });
    const secteur = worth.indexOf(Math.max(...worth)), c = v.tirage[secteur]!, share = me.energie / left, want = c === "inverse" ? 0 : Math.round(share + (k.audace - 0.5) * 1.6 + (a - 0.6));
    return { secteur, effort: clamp(want, 0, Math.min(3, Math.floor(me.energie / (c === "penurie" ? 2 : 1)))) };
  },
  resolve(s, moves, r, ev) {
    const done = moves.flatMap((m) => (m.choice ? [{ m, c: CONTRAINTES[s.tirage[m.choice.secteur]!]!, e: m.choice.effort, f: facteur(s, CONTRAINTES[s.tirage[m.choice.secteur]!]!, m.seat) }] : [])), low = Math.min(...done.filter((d) => d.c === "inverse" && hit(d.m)).map((d) => d.e));
    for (const { m, c, e, f } of done) {
      s.energie[m.seat]! -= cout(c, e);
      const clean = m.strength >= m.score - 1e-9, quick = m.ms === undefined || m.ms <= s.r.sablier * 1000, good = hit(m) && (c !== "indice" || clean);
      if (!good) { s.serie[m.seat] = 0; const loss = c === "filet" ? Math.min(s.score[m.seat]!, Math.round(s.r.base * (0.6 + 0.2 * e))) : 0; s.score[m.seat]! -= loss; ev.push({ k: loss ? "chute" : "echoue", s: m.seat, x: c, n: loss }); continue; }
      const push = c === "inverse" ? 1 : 1 + s.r.effort * e, mult = c === "sablier" && !quick ? 0.7 : f, won = Math.round(s.r.base * m.strength * push * mult) + (c === "inverse" && e === low ? Math.round(s.r.base * 0.8) : 0);
      s.serie[m.seat]!++; s.score[m.seat]! += won; if (c === "penurie") s.energie[m.seat] = Math.min(s.r.energie, s.energie[m.seat]! + 2 + e); ev.push({ k: c === "sablier" && !quick ? "trop-tard" : "tient", s: m.seat, x: c, n: won });
    }
    if (s.round >= s.rounds) return bilan(s, { reason: "roue-arretee", scores: s.score });
    s.round++; s.tirage = spin(r); ev.push({ k: "tourne" }); return null;
  },
  view: (s, i) => ({ round: s.round, rounds: s.rounds, tirage: s.tirage.map((k) => CONTRAINTES[k]!), sujet: sujet(s.sujets[s.round - 1]!), impose: sujet(s.impose[s.round - 1]!), energieMax: s.r.energie, sablier: s.r.sablier, base: s.r.base, moi: i === null ? null : { energie: s.energie[i]!, rang: place(s, i) }, joueurs: s.score.map((score, k) => ({ score, energie: s.energie[k]!, serie: s.serie[k]! })), facteur: s.tirage.map((k) => Math.round(facteur(s, CONTRAINTES[k]!, i) * 100) / 100) }),
});
