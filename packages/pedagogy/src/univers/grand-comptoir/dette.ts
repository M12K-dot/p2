/**
 * La Dette. Une passerelle à péage au-dessus du fleuve. On n'a rien en poche : chaque travée s'achète à crédit.
 *
 * On avance d'une, deux ou trois travées ; plus le pas est grand, plus il coûte cher et plus la question est
 * dure. La dette se porte en sacs sur le dos : trop chargé, on ne fait plus que de petits pas, puis plus aucun.
 * Rembourser demande aussi une bonne réponse. Une dette pèse un peu plus à chaque manche, d'une somme fixe,
 * jamais en pourcentage. Pour gagner : être de l'autre côté, et ne plus rien devoir.
 */
import { RuleError, clamp, drawTopics, field, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, paie, sujet, z, type Socle, type Sujet } from "./commun";
import { CHARGES } from "./listes";

const Rules = z.object({ rounds: z.int().min(5).max(16).default(12), shortRounds: z.int().min(4).max(12).default(8), travees: z.int().min(4).max(20).default(10), shortTravees: z.int().min(3).max(12).default(6), pas1: z.int().min(1).max(60).default(8), pas2: z.int().min(1).max(90).default(20), pas3: z.int().min(1).max(120).default(34), rembourse: z.int().min(10).max(100).default(50), poids: z.int().min(0).max(20).default(2) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; travees: number; sujets: Topic[]; dette: number[]; ou: number[]; arrive: number[]; max: number[] };
export type DetteChoice = { pas: 1 | 2 | 3 } | { rembourse: true };
export type DetteView = { round: number; rounds: number; travees: number; prix: [number, number, number]; rembourse: number; poids: number; vent: boolean; sujets: Sujet[]; dette: number; ou: number; permis: number; joueurs: { ou: number; dette: number; fini: boolean }[] };
const vent = (s: S) => s.variant === "vent" && s.round % 3 === 0;
/** Le plus grand pas qu'on peut faire avec cette charge. */
export const permis = (dette: number) => 3 - CHARGES.filter((c) => dette >= c).length;
const libre = (s: S, i: number) => Math.min(vent(s) ? 1 : 3, permis(s.dette[i]!), s.travees - s.ou[i]!);
const fini = (s: S, i: number) => s.ou[i]! >= s.travees && s.dette[i] === 0;

export const dette = jeu<S, DetteChoice, DetteView, R>({
  rules: Rules, variants: ["classique", "vent"], seats: { min: 1, max: 40, fill: 4 },
  setup: (o, r, b) => ({ ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, travees: o.short ? o.rules.shortTravees : o.rules.travees, sujets: drawTopics(o.topics, 2, r), dette: o.seats.map(() => 0), ou: o.seats.map(() => 0), arrive: o.seats.map(() => 0), max: o.seats.map(() => 0) }),
  active: (s, i) => !fini(s, i),
  check(s, i, raw) { if (field(raw, "rembourse") === true) { if (!s.dette[i]) throw new RuleError("rien-a-rembourser"); return { rembourse: true }; } const pas = entier(raw, "pas", 1, 3) as 1 | 2 | 3; if (pas > libre(s, i)) throw new RuleError("trop-charge"); return { pas }; },
  demand: (s, _i, c) => ("pas" in c ? { topic: s.sujets[0]!.id, difficulty: cran(s.base, c.pas - 1) } : { topic: s.sujets[1]!.id, difficulty: s.base }),
  bot(s, i, r) { const l = libre(s, i), d = s.dette[i]!; if (l < 1 || (d > 0 && (s.ou[i]! >= s.travees || d > 30 + 40 * r.next()))) return { rembourse: true }; return { pas: clamp(r.int(1, 3), 1, l) as 1 | 2 | 3 }; },
  joue(s, coups, _r, ev) {
    const prix = [s.r.pas1, s.r.pas2, s.r.pas3];
    for (const c of coups) {
      const i = c.s;
      if ("pas" in c.c) { if (!c.ok) { ev.push({ k: "planche-tremble", s: i }); continue; } s.ou[i]! += c.c.pas; s.dette[i]! += prix[c.c.pas - 1]!; ev.push({ k: "avance", s: i, n: c.c.pas, t: s.ou[i]! }); }
      else { if (!c.ok) { ev.push({ k: "guichet-ferme", s: i }); continue; } const n = Math.min(s.dette[i]!, paie(s.r.rembourse, c)); s.dette[i]! -= n; ev.push({ k: "rembourse", s: i, n }); }
      if (fini(s, i)) { s.arrive[i] = s.round; ev.push({ k: "traverse", s: i }); }
    }
    s.dette.forEach((d, i) => { if (d > 0) s.dette[i] = d + s.r.poids; s.max[i] = Math.max(s.max[i]!, s.dette[i]!); });
  },
  finie: (s) => s.ou.every((_, i) => fini(s, i)),
  suite(s) { s.sujets.reverse(); },
  bilan: (s) => bilan(s, { reason: s.ou.some((_, i) => fini(s, i)) ? "traversee" : "pont-ferme", scores: s.ou.map((o, i) => (s.bien[i] ? Math.max(0, o * 10 - s.dette[i]! / 2 + (fini(s, i) ? 50 + 5 * (s.rounds - s.arrive[i]!) : 0)) : 0)), won: (i) => fini(s, i), exploit: (i) => s.max[i]! < CHARGES[1] }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, travees: s.travees, prix: [s.r.pas1, s.r.pas2, s.r.pas3], rembourse: s.r.rembourse, poids: s.r.poids, vent: vent(s), sujets: s.sujets.map(sujet), dette: i === null ? 0 : s.dette[i]!, ou: i === null ? 0 : s.ou[i]!, permis: i === null ? 0 : Math.max(0, libre(s, i)), joueurs: s.ou.map((ou, k) => ({ ou, dette: s.dette[k]!, fini: fini(s, k) })) }),
});
