/**
 * La Synchronisation. Toute la salle dans le même camp, et une seule mesure : répondre juste au même tour.
 *
 * Trois vagues par échange : à deux, à quelques-uns, à presque tous. On choisit la sienne en voyant où vont les
 * autres, et l'on répond. Une vague se lève si assez de ceux qui l'ont choisie réussissent ensemble, et plus elle
 * est grande, plus elle monte haut, bien plus que la somme de chacun. Sinon elle ne retombe sur personne : elle
 * ne se lève pas, c'est tout. Deux échanges de suite avec une vague, et la cadence ajoute un bonus.
 * Un élève seul vise un peu moins haut : ses guerriers ne sautent que s'il réussit.
 */
import type { Topic } from "../moteur";
import { bilanSalle, cran, entier, jeu, part, suite, sujet, tire, z, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(5).max(16).default(10), shortRounds: z.int().min(4).max(10).default(7), exigence: z.number().min(0.2).max(2).default(1), seul: z.number().min(0.3).max(1).default(0.82), cadence: z.int().min(0).max(5).default(1), cadenceMax: z.int().min(0).max(10).default(4) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; pool: Topic[]; sujets: Topic[]; vagues: { faut: number; vaut: number }[]; hauteur: number; but: number; cadence: number; leves: number[] };
export type SynchroChoice = { vague: number };
export type SynchroView = { round: number; rounds: number; hauteur: number; but: number; cadence: number; bonus: number; vagues: (Sujet & { faut: number; vaut: number })[]; leves: number[] };
/** À deux, puis un tiers de la salle au moins, puis presque tous. Seul dans la salle : des vagues à un. */
export function vaguesPour(n: number) { const a = Math.min(2, n), b = Math.max(a, Math.min(n, Math.max(3, Math.ceil(n * 0.45)))), c = Math.max(b, Math.ceil(n * 0.75)); return [a, b, c].map((faut, k) => ({ faut, vaut: Math.round(faut * [1.5, 2, 2.6][k]!) })); }
const ajout = (s: S) => Math.min(s.r.cadenceMax, s.cadence * s.r.cadence);

export const synchro = jeu<S, SynchroChoice, SynchroView, R>({
  rules: Rules, variants: ["classique", "crescendo"], seats: { min: 1, max: 40, fill: 6 }, teams: 0, shares: () => true,
  setup(o, r, b) { const pool = tire(o.topics, Math.max(3, o.topics.length), r), rounds = o.short ? o.rules.shortRounds : o.rules.rounds, vagues = vaguesPour(o.seats.length), seul = o.seats.filter((x) => !x.bot).length <= 1 ? o.rules.seul : 1; return { ...b, r: o.rules, rounds, pool, sujets: pool.slice(0, 3), vagues, hauteur: 0, but: Math.round(rounds * vagues[1]!.vaut * Math.min(0.8, 0.58 + 0.01 * o.seats.length) * o.rules.exigence * seul), cadence: 0, leves: o.seats.map(() => 0) }; },
  check: (_s, _i, raw) => ({ vague: entier(raw, "vague", 0, 2) }),
  demand: (s, _i, c) => ({ topic: s.sujets[c.vague]!.id, difficulty: cran(s.base) }),
  // tous ne lisent pas la salle pareil, mais la plupart suivent la même vague que le meneur de l'échange
  bot(s, _i, r) { const x = r.next(), m = (s.round * 7 + s.hauteur) % 5 === 0 ? 2 : 1; return { vague: x < 0.72 ? m : x < 0.88 ? 1 : 0 }; },
  joue(s, coups, _r, ev) {
    let leve = false;
    for (const c of coups) if (!c.ok) ev.push({ k: "rate", s: c.s, t: c.c.vague }); else s.apport[c.s]! += part(1, c);
    for (const k of suite(3)) {
      const l = coups.filter((c) => c.ok && c.c.vague === k), v = s.vagues[k]!; if (!l.length) continue;
      for (const c of l) ev.push({ k: "bond", s: c.s, t: k });
      if (l.length < v.faut) { ev.push({ k: "presque", t: k, n: v.faut - l.length }); continue; }
      const n = v.vaut + ajout(s); s.hauteur += n; leve = true; for (const c of l) { s.apport[c.s]! += 10; s.leves[c.s]!++; } ev.push({ k: "vague", t: k, n, o: l.length });
    }
    s.cadence = leve ? s.cadence + 1 : 0;
  },
  finie: (s) => s.hauteur >= s.but,
  suite(s, r) { s.sujets = tire(s.pool, 3, r); if (s.variant === "crescendo") s.vagues = vaguesPour(s.equipe.length).map((v, k) => ({ faut: Math.min(s.equipe.length, v.faut + (s.round > s.rounds / 2 && k ? 1 : 0)), vaut: v.vaut + (s.round > s.rounds / 2 ? 2 + k : 0) })); },
  bilan: (s) => bilanSalle(s, s.hauteur >= s.but, { reason: s.hauteur >= s.but ? "a-l-unisson" : "vague-basse", exploit: (i) => s.leves[i]! >= Math.ceil(s.round / 2) }),
  view: (s) => ({ round: s.round, rounds: s.rounds, hauteur: s.hauteur, but: s.but, cadence: s.cadence, bonus: ajout(s), vagues: s.vagues.map((v, k) => ({ ...v, ...sujet(s.sujets[k]!) })), leves: [...s.leves] }),
});
