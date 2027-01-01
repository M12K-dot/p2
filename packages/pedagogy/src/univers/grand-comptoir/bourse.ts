/**
 * Le Grand jeu financier. La partie longue : six maisons fictives, une bourse, et quatre trimestres.
 *
 * On commence par fonder sa part dans une maison. Ensuite, à chaque manche, un ordre et un seul : acheter,
 * vendre, ou travailler pour une maison, qui prend alors de la valeur. La question porte sur le sujet de la
 * maison, et l'ordre ne passe que si elle est réussie. Les nouvelles de la manche suivante sont affichées
 * d'avance : on les lit, on n'est jamais surpris. Tous les trois tours, un dividende attend au guichet, pour qui
 * a réussi ce tour-là. À la fin, on compte ses jetons et la valeur de ses parts.
 */
import { RuleError, clamp, drawTopics, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, cran, entier, jeu, paie, parmi, rang, sujet, z, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(7).max(20).default(13), shortRounds: z.int().min(5).max(12).default(7), depart: z.int().min(40).max(400).default(100), cours: z.int().min(8).max(60).default(20), parts: z.int().min(1).max(10).default(3), lot: z.int().min(1).max(12).default(5), paie: z.int().min(0).max(60).default(14), elan: z.int().min(0).max(10).default(2), nouvelle: z.int().min(0).max(20).default(5), trimestre: z.int().min(2).max(6).default(3), dividende: z.int().min(0).max(50).default(15), plancher: z.int().min(1).max(20).default(5), plafond: z.int().min(30).max(300).default(90) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; sujets: Topic[]; cours: number[]; histoire: number[][]; caisse: number[]; parts: number[][]; maison: (number | null)[]; /** Ce qui arrivera à chaque maison à la fin de la manche. */ nouvelles: number[]; dividendes: number[] };
export type BourseChoice = { fonde: number } | { ordre: "achat" | "vente"; c: number; n: number } | { ordre: "travail"; c: number };
export type BourseView = { round: number; rounds: number; fonde: boolean; caisse: number; valeur: number; maison: number | null; lot: number; paie: number; trimestre: number; /** Manches avant le prochain dividende, celle-ci comprise. */ avant: number; dividende: number; maisons: (Sujet & { cours: number; histoire: number[]; parts: number; nouvelle: number })[]; joueurs: { valeur: number; maison: number | null }[] };
const valeur = (s: S, i: number) => s.caisse[i]! + s.parts[i]!.reduce((a, n, c) => a + n * s.cours[c]!, 0);
/** Deux bonnes nouvelles et deux mauvaises par manche ; en variante « krach », une mauvaise pour toutes au milieu de la partie. */
function annonce(s: Pick<S, "r" | "variant" | "rounds">, round: number, r: Rng): number[] {
  if (s.variant === "krach" && round === Math.ceil(s.rounds / 2) + 1) return rang(6).map(() => -s.r.nouvelle);
  const o = r.shuffle(rang(6)), out = rang(6).map(() => 0); o.slice(0, 2).forEach((c, k) => { out[c] = s.r.nouvelle - 2 * k; }); o.slice(2, 4).forEach((c, k) => { out[c] = -(s.r.nouvelle - 1 - 2 * k); }); return out;
}

export const bourse = jeu<S, BourseChoice, BourseView, R>({
  rules: Rules, variants: ["classique", "krach"], seats: { min: 2, max: 40, fill: 6 },
  setup(o, r, b) { const s = { ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, sujets: drawTopics(o.topics, 6, r), cours: rang(6).map(() => o.rules.cours + r.int(-3, 3)), caisse: o.seats.map(() => o.rules.depart), parts: o.seats.map(() => rang(6).map(() => 0)), maison: o.seats.map(() => null), dividendes: o.seats.map(() => 0) }; return { ...s, histoire: s.cours.map((x) => [x]), nouvelles: annonce(s, 1, r) }; },
  check(s, i, raw) {
    if (s.round === 1) return { fonde: entier(raw, "fonde", 0, 5) };
    const ordre = parmi(raw, "ordre", ["achat", "vente", "travail"] as const), c = entier(raw, "c", 0, 5); if (ordre === "travail") return { ordre, c };
    const n = entier(raw, "n", 1, s.r.lot); if (ordre === "achat" && n * s.cours[c]! > s.caisse[i]!) throw new RuleError("trop-cher"); if (ordre === "vente" && n > s.parts[i]![c]!) throw new RuleError("pas-assez-de-parts"); return { ordre, c, n };
  },
  demand: (s, _i, c) => ({ topic: s.sujets["fonde" in c ? c.fonde : c.c]!.id, difficulty: cran(s.base, "n" in c && c.n >= 4 ? 1 : 0) }),
  bot(s, i, r) {
    if (s.round === 1) return { fonde: r.int(0, 5) };
    const good = rang(6).sort((a, b) => s.nouvelles[b]! - s.nouvelles[a]! || s.cours[a]! - s.cours[b]!), bad = [...good].reverse().find((c) => s.parts[i]![c]! > 0 && s.nouvelles[c]! < 0), x = r.next(), left = s.rounds - s.round;
    if (bad !== undefined && x < 0.35) return { ordre: "vente", c: bad, n: Math.min(s.r.lot, s.parts[i]![bad]!) };
    const c = good[r.next() < 0.6 ? 0 : 1]!, n = Math.min(s.r.lot, Math.floor(s.caisse[i]! / s.cours[c]!)); if (left > 0 && n > 0 && x < 0.75) return { ordre: "achat", c, n: r.int(Math.min(2, n), n) };
    return { ordre: "travail", c: s.maison[i] ?? c };
  },
  joue(s, coups, _r, ev) {
    const cours = [...s.cours], flux = rang(6).map(() => 0), k = 5 / Math.max(5, s.caisse.length);
    for (const c of coups) {
      if (!c.ok) { ev.push({ k: "ordre-refuse", s: c.s, t: "fonde" in c.c ? c.c.fonde : c.c.c }); continue; }
      const i = c.s;
      if ("fonde" in c.c) { s.maison[i] = c.c.fonde; s.parts[i]![c.c.fonde]! += s.r.parts; ev.push({ k: "fonde", s: i, t: c.c.fonde, n: s.r.parts }); continue; }
      const h = c.c.c; if (c.c.ordre === "travail") { const n = paie(s.r.paie, c); s.caisse[i]! += n; flux[h]! += s.r.elan; ev.push({ k: "travaille", s: i, t: h, n }); continue; }
      const n = c.c.n, prix = n * cours[h]!; if (c.c.ordre === "achat") { s.caisse[i]! -= prix; s.parts[i]![h]! += n; flux[h]! += n / 3; ev.push({ k: "achat", s: i, t: h, n }); } else { s.caisse[i]! += prix; s.parts[i]![h]! -= n; flux[h]! -= n / 3; ev.push({ k: "vente", s: i, t: h, n }); }
    }
    if (s.round > 1 && s.round % s.r.trimestre === 0) for (const c of coups) if (c.ok) { const n = Math.round((s.parts[c.s]!.reduce((a, q, h) => a + q * cours[h]!, 0) * s.r.dividende) / 100); if (n) { s.caisse[c.s]! += n; s.dividendes[c.s]!++; ev.push({ k: "dividende", s: c.s, n }); } }
    s.cours = cours.map((x, h) => { const y = clamp(Math.round(x + flux[h]! * k + s.nouvelles[h]!), s.r.plancher, s.r.plafond); if (s.nouvelles[h]) ev.push({ k: "nouvelle", t: h, n: s.nouvelles[h]! }); if (y !== x) ev.push({ k: y > x ? "cours-monte" : "cours-baisse", t: h, n: y }); s.histoire[h]!.push(y); return y; });
  },
  suite(s, r) { s.nouvelles = annonce(s, s.round, r); },
  bilan: (s) => bilan(s, { reason: "bilan", scores: s.caisse.map((_, i) => (s.bien[i] ? valeur(s, i) : 0)), exploit: (i) => s.dividendes[i]! >= 2 && valeur(s, i) >= 2 * s.r.depart }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, fonde: s.round === 1, caisse: i === null ? 0 : s.caisse[i]!, valeur: i === null ? 0 : valeur(s, i), maison: i === null ? null : s.maison[i] ?? null, lot: s.r.lot, paie: s.r.paie, trimestre: Math.ceil(s.round / s.r.trimestre), avant: (s.r.trimestre - (s.round % s.r.trimestre)) % s.r.trimestre, dividende: s.r.dividende, maisons: s.sujets.map((t, c) => ({ ...sujet(t), cours: s.cours[c]!, histoire: [...s.histoire[c]!], parts: i === null ? 0 : s.parts[i]![c]!, nouvelle: s.nouvelles[c]! })), joueurs: s.caisse.map((_, k) => ({ valeur: valeur(s, k), maison: s.maison[k] ?? null })) }),
});
