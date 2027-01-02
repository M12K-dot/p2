/**
 * Le Contrat dangereux. Deux contrats sur le bureau. Dans l'un ou l'autre, une clause peut mentir.
 *
 * Chaque clause pose un calcul et en donne le résultat. Une clause piégée donne un résultat faux, toujours en
 * défaveur de qui signe. On choisit un contrat, on refait les comptes, puis on signe, ou l'on montre la clause
 * du doigt. La question du cours donne la parole : ratée, rien ne se signe et rien ne se perd. Signer un
 * contrat piégé coûte ; dénoncer une clause honnête ne rapporte rien. Après chaque manche, les comptes sont refaits.
 */
import { field } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, cran, entier, jeu, paie, rang, z, type Socle } from "./commun";
import { CLAUSES, clause, juste, type Clause } from "./clauses";

const Rules = z.object({ rounds: z.int().min(4).max(12).default(8), shortRounds: z.int().min(3).max(8).default(5), court: z.int().min(5).max(60).default(20), long: z.int().min(10).max(100).default(32), amende: z.int().min(0).max(50).default(12), pieges: z.int().min(20).max(100).default(68), depart: z.int().min(0).max(100).default(20) });
type R = z.infer<typeof Rules>;
type Contrat = { clauses: Clause[]; piege: number | null; vaut: number };
type S = Socle & { r: R; bureau: [Contrat, Contrat]; hier: Contrat[]; dit: ({ contrat: number; piege: number | null; bon: boolean } | null)[]; bourse: number[]; bons: number[]; erreurs: number[] };
export type ContratChoice = { contrat: 0 | 1; piege: number | null };
type Relu = { clauses: (Clause & { juste: number })[]; piege: number | null };
export type ContratView = { round: number; rounds: number; bourse: number; amende: number; bureau: { clauses: Clause[]; vaut: number }[]; /** Les contrats de la manche passée, comptes refaits. */ hier: Relu[]; mien: { contrat: number; piege: number | null; bon: boolean } | null; joueurs: { bourse: number; bons: number }[] };
function redige(s: Pick<S, "r" | "variant" | "base">, r: Rng, n: number, vaut: number): Contrat {
  const piege = r.int(1, 100) <= s.r.pieges ? r.int(0, n - 1) : null, dur = s.variant === "petites-lignes" ? 3 : s.base;
  return { clauses: r.shuffle(CLAUSES).slice(0, n).map((k, i) => clause(k, r, dur, i === piege)), piege, vaut };
}
const bureau = (s: Pick<S, "r" | "variant" | "base">, r: Rng): [Contrat, Contrat] => [redige(s, r, 3, s.r.court), redige(s, r, s.variant === "petites-lignes" ? 6 : 5, s.r.long)];

export const contrat = jeu<S, ContratChoice, ContratView, R>({
  rules: Rules, variants: ["classique", "petites-lignes"], seats: { min: 1, max: 40, fill: 5 },
  setup(o, r, b) { const s = { ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, hier: [], dit: o.seats.map(() => null), bourse: o.seats.map(() => o.rules.depart), bons: o.seats.map(() => 0), erreurs: o.seats.map(() => 0) }; return { ...s, bureau: bureau(s, r) }; },
  check(s, _i, raw) { const contrat = entier(raw, "contrat", 0, 1) as 0 | 1; return { contrat, piege: field(raw, "piege") === null ? null : entier(raw, "piege", 0, s.bureau[contrat].clauses.length - 1) }; },
  demand: (s, _i, c) => ({ topic: null, difficulty: cran(s.base, c.contrat ? 1 : 0) }),
  bot(s, _i, r) { const contrat = r.int(0, 1) as 0 | 1, c = s.bureau[contrat]; return { contrat, piege: r.next() < 0.7 ? c.piege : r.pick([null, ...rang(c.clauses.length)]) }; },
  joue(s, coups, _r, ev) {
    s.dit = s.dit.map(() => null);
    for (const c of coups) {
      const k = s.bureau[c.c.contrat]!; if (!c.ok) { ev.push({ k: "encre-seche", s: c.s }); continue; }
      const bon = c.c.piege === k.piege; s.dit[c.s] = { ...c.c, bon };
      if (bon) { const n = paie(k.vaut, c); s.bourse[c.s]! += n; s.bons[c.s]!++; ev.push({ k: c.c.piege === null ? "signe-bien" : "denonce", s: c.s, t: c.c.contrat, n }); }
      else if (c.c.piege === null) { const n = Math.min(s.bourse[c.s]!, s.r.amende); s.bourse[c.s]! -= n; s.erreurs[c.s]!++; ev.push({ k: "signe-piege", s: c.s, t: c.c.contrat, n }); }
      else { s.erreurs[c.s]!++; ev.push({ k: "denonce-tort", s: c.s, t: c.c.contrat }); }
    }
    s.bureau.forEach((k, t) => ev.push(k.piege === null ? { k: "contrat-sain", t } : { k: "piege-montre", t, n: k.piege }));
    s.hier = [...s.bureau];
  },
  suite(s, r) { s.bureau = bureau(s, r); },
  bilan: (s) => bilan(s, { reason: "registre", scores: s.bourse.map((b, i) => (s.bien[i] ? b : 0)), exploit: (i) => s.bons[i]! >= Math.ceil(s.rounds / 2) && s.erreurs[i] === 0 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, bourse: i === null ? 0 : s.bourse[i]!, amende: s.r.amende, bureau: s.bureau.map((c) => ({ clauses: c.clauses.map((x) => ({ ...x })), vaut: c.vaut })), hier: s.hier.map((c) => ({ piege: c.piege, clauses: c.clauses.map((x) => ({ ...x, juste: juste(x) })) })), mien: i === null ? null : s.dit[i] ?? null, joueurs: s.bourse.map((bourse, k) => ({ bourse, bons: s.bons[k]! })) }),
});
