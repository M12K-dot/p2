/**
 * La Crise économique. Le fleuve monte, les prix tombent, et trois piliers tiennent la grande halle.
 *
 * À chaque manche, la crue frappe chaque pilier, et l'on sait d'avance lequel prendra le plus. On soutient un
 * pilier, pour tout le monde, ou l'on met des jetons à l'abri, pour soi. Si un seul pilier cède, la halle tombe :
 * personne ne gagne, et il ne reste à chacun que son abri. Si elle tient, on partage ce qu'elle vaut encore, et
 * chaque soutien est payé. Tout protéger pour soi, c'est risquer de tout perdre avec les autres.
 */
import { clamp, drawTopics, field, sum, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, entier, jeu, paie, rang, sujet, z, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(4).max(12).default(8), shortRounds: z.int().min(3).max(8).default(5), pilier: z.int().min(20).max(200).default(60), soutien: z.int().min(4).max(60).default(16), crue: z.number().min(2).max(30).default(10.5), shortCrue: z.number().min(2).max(40).default(14), abri: z.int().min(2).max(40).default(12), merite: z.int().min(0).max(30).default(7), guerrier: z.number().min(0.2).max(1).default(0.62) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; sujets: Topic[]; vie: number[]; coup: number[]; abri: number[]; soutiens: number[]; poids: number; court: boolean };
export type CriseChoice = { pilier: number } | { abri: true };
export type CriseView = { round: number; rounds: number; plein: number; piliers: (Sujet & { vie: number; coup: number })[]; soutien: number; abriPar: number; abri: number; soutiens: number; merite: number; abriSujet: Sujet; joueurs: { abri: number; soutiens: number }[] };
/** La force de la crue : plus de monde, plus d'eau ; elle grossit au fil des manches. */
function frappe(s: Pick<S, "r" | "poids" | "variant" | "rounds" | "vie" | "court">, round: number, r: Rng): number[] {
  const total = (s.court ? s.r.shortCrue : s.r.crue) * s.poids * (0.75 + (0.5 * round) / s.rounds), up = rang(3).filter((k) => s.vie[k]! > 0), gros = r.pick(up.length ? up : [0, 1, 2]), part = s.variant === "tempete" ? [0.64, 0.18] : [0.5, 0.25];
  return rang(3).map((k) => Math.round(total * (k === gros ? part[0]! : part[1]!)));
}

export const crise = jeu<S, CriseChoice, CriseView, R>({
  rules: Rules, variants: ["classique", "tempete"], seats: { min: 1, max: 40, fill: 4 },
  // toute la halle tient ou tombe ensemble : c'est le seul camp
  camp: () => 0, shares: () => true,
  setup(o, r, b) { const poids = sum(o.seats.map((x) => (x.bot ? o.rules.guerrier : 1))), vie = rang(3).map(() => Math.round((o.rules.pilier * Math.max(2, poids)) / 3)), s = { ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, sujets: drawTopics(o.topics, 4, r), vie, abri: o.seats.map(() => 0), soutiens: o.seats.map(() => 0), poids, court: o.short }; return { ...s, coup: frappe(s, 1, r) }; },
  check: (_s, _i, raw) => (field(raw, "abri") === true ? { abri: true } : { pilier: entier(raw, "pilier", 0, 2) }),
  demand: (s, _i, c) => ({ topic: s.sujets["abri" in c ? 3 : c.pilier]!.id, difficulty: s.base }),
  bot(s, _i, r) { const after = s.vie.map((v, k) => v - s.coup[k]!), weak = rang(3).sort((a, b) => after[a]! - after[b]! || a - b); if (Math.min(...after) > 14 * s.poids / 3 && r.next() < 0.35) return { abri: true }; return { pilier: r.next() < 0.6 ? weak[0]! : r.next() < 0.7 ? weak[1]! : weak[2]! }; },
  joue(s, coups, _r, ev) {
    const max = Math.round((s.r.pilier * Math.max(2, s.poids)) / 3);
    for (const c of coups) {
      if (!c.ok) { ev.push({ k: "etai-tombe", s: c.s, ...("pilier" in c.c ? { t: c.c.pilier } : {}) }); continue; }
      if ("abri" in c.c) { const n = paie(s.r.abri, c); s.abri[c.s]! += n; ev.push({ k: "abrite", s: c.s, n }); continue; }
      const k = c.c.pilier, n = paie(s.r.soutien, c); s.vie[k] = clamp(s.vie[k]! + n, 0, max); s.soutiens[c.s]!++; ev.push({ k: "etaie", s: c.s, t: k, n });
    }
    s.coup.forEach((n, k) => { s.vie[k] = Math.max(0, s.vie[k]! - n); ev.push({ k: "crue", t: k, n }); });
    s.vie.forEach((v, k) => { if (v === 0) ev.push({ k: "pilier-cede", t: k }); });
  },
  finie: (s) => s.vie.some((v) => v === 0),
  suite(s, r) { s.coup = frappe(s, s.round, r); },
  bilan(s) {
    const debout = s.vie.every((v) => v > 0), max = Math.round((s.r.pilier * Math.max(2, s.poids)) / 3), part = debout ? Math.round((60 * sum(s.vie)) / (3 * max)) : 0;
    return bilan(s, { reason: debout ? "halle-debout" : "halle-tombee", scores: s.abri.map((a, i) => a + (debout && s.bien[i] ? part + s.r.merite * s.soutiens[i]! : 0)), won: () => debout, exploit: (i) => s.soutiens[i]! >= Math.ceil(s.rounds / 2) });
  },
  view: (s, i) => ({ round: s.round, rounds: s.rounds, plein: Math.round((s.r.pilier * Math.max(2, s.poids)) / 3), piliers: s.vie.map((vie, k) => ({ ...sujet(s.sujets[k]!), vie, coup: s.coup[k]! })), soutien: s.r.soutien, abriPar: s.r.abri, abri: i === null ? 0 : s.abri[i]!, soutiens: i === null ? 0 : s.soutiens[i]!, merite: s.r.merite, abriSujet: sujet(s.sujets[3]!), joueurs: s.abri.map((abri, k) => ({ abri, soutiens: s.soutiens[k]! })) }),
});
