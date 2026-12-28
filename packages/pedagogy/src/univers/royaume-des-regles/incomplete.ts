/**
 * Le Jeu à information incomplète. La reine demande un avis, et il manque presque tout pour le donner.
 *
 * Quatre propositions, cinq données cachées ; certaines ne servent à rien. Chaque bonne réponse fait venir
 * une donnée, à choisir. On tranche quand on veut : un avis juste vaut d'autant plus qu'on a peu demandé.
 * Savoir ce qui compte vaut mieux que tout savoir.
 */
import { RuleError, drawTopics, field, type Topic } from "../moteur";
import { Rng } from "../../rng";
import { bilan, mode, nombre, range, sujet, z, type Base, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(3).max(24).default(14), shortRounds: z.int().min(2).max(16).default(9), avis: z.int().min(1).max(4).default(3), shortAvis: z.int().min(1).max(3).default(2), juste: z.int().min(4).max(40).default(14), cout: z.int().min(0).max(5).default(2) });
type R = z.infer<typeof Rules>;
/** Une question de la reine : comment tirer les cinq données d'une proposition, et ce qui la rend bonne. */
type Dossier = { tire: (r: Rng) => number[]; vaut: (x: readonly number[]) => number; utiles: number[] };
const pas = (r: Rng, a: number, b: number, k: number) => a + k * r.int(0, Math.floor((b - a) / k));
/** Les textes suivent cet ordre, et l'ordre des données. */
export const DOSSIERS: readonly Dossier[] = [
  { tire: (r) => [pas(r, 60, 240, 20), pas(r, 10, 40, 5), r.int(6, 11), r.int(4, 30), r.int(1, 9)], vaut: ([d, v, h]) => -(h! + d! / v!), utiles: [0, 1, 2] }, // le bateau arrivé le premier
  { tire: (r) => [r.int(2, 9), r.int(2, 8), r.int(1, 6), pas(r, 1850, 1990, 10), r.int(2, 9)], vaut: ([a, b, c]) => a! * b! * c!, utiles: [0, 1, 2] }, // la citerne qui contient le plus
  { tire: (r) => [r.int(3, 12), r.int(8, 30), r.int(0, 60), pas(r, 200, 900, 50), r.int(3, 20)], vaut: ([a, b, c]) => a! * b! - c!, utiles: [0, 1, 2] }, // le champ qui donne le plus
  { tire: (r) => [r.int(4, 16), r.int(5, 20), pas(r, 10, 90, 10), pas(r, 40, 120, 10), r.int(2, 15)], vaut: ([a, b, c]) => -(a! * b! + c!), utiles: [0, 1, 2] }, // la troupe la moins chère
  { tire: (r) => { const n = pas(r, 40, 200, 20); return [Math.round((n * r.int(35, 95)) / 100), n, r.int(4, 18), pas(r, 1950, 2010, 5), r.int(1, 30)]; }, vaut: ([a, b]) => a! / b!, utiles: [0, 1] }, // l'école au meilleur taux de réussite
  { tire: (r) => [pas(r, 5, 100, 5), r.int(2, 12), pas(r, 100, 900, 100), pas(r, 50, 400, 50), r.int(1, 5)], vaut: ([a, b]) => -(a! * b!), utiles: [0, 1] }, // la lampe qui use le moins d'énergie
  { tire: (r) => { const v = r.int(2, 20); return [v * r.int(2, 19), v, pas(r, 5, 60, 5), r.int(15, 35), r.int(1, 9)]; }, vaut: ([a, b]) => a! / b!, utiles: [0, 1] }, // le métal le plus dense
  { tire: (r) => { const d = pas(r, 100, 1200, 50); return [d, d + pas(r, 150, 1400, 50), r.int(2, 9), r.int(2, 12), pas(r, 5, 25, 5)]; }, vaut: ([a, b]) => b! - a!, utiles: [0, 1] }, // la marche qui monte le plus
  { tire: (r) => [pas(r, 20, 900, 20), pas(r, 10, 300, 10), pas(r, 50, 1200, 50), r.int(1, 9), pas(r, 1880, 1960, 5)], vaut: ([a, b]) => a! / b!, utiles: [0, 1] }, // la ville la plus dense
  { tire: (r) => [pas(r, 20, 400, 20), r.int(1, 8), r.int(4, 30), pas(r, 200, 900, 50), r.int(1, 9)], vaut: ([a, b]) => a! / b!, utiles: [0, 1] }, // le sirop le plus sucré
];
const CHOIX = 4, DONNEES = 5;
type Cas = { d: number; x: number[][]; bon: number };
/** Quatre propositions dont une est nettement la meilleure, et qu'une donnée utile en moins ferait souvent rater. */
export function cas(d: number, r: Rng): Cas {
  for (;;) { const x = range(CHOIX).map(() => DOSSIERS[d]!.tire(r)), v = x.map(DOSSIERS[d]!.vaut), top = Math.max(...v), next = Math.max(...v.filter((_, i) => i !== v.indexOf(top))); if (top - next >= Math.max(Math.abs(top), Math.abs(next)) * 0.06) return { d, x, bon: v.indexOf(top) }; }
}
type Bureau = { k: number; vues: number[]; justes: number; pts: number; avis: { d: number; dit: number; bon: number; n: number }[] };
export type IncompleteState = Base & { r: R; topics: Topic[]; cas: Cas[]; b: Bureau[] };
export type IncompleteChoice = { demande: number } | { tranche: number };
export type IncompleteView = { avis: number; avisMax: number; dossier: number; donnees: (number[] | null)[]; sujets: Sujet[]; vaut: number; passes: { d: number; dit: number; bon: number; n: number }[]; joueurs: { fait: number; pts: number; vues: number }[]; fini: boolean };
const prix = (r: R, n: number) => Math.max(r.juste - r.cout * n, Math.ceil(r.juste / 4));

export const incomplete = mode<IncompleteState, IncompleteChoice, IncompleteView, R>({
  rules: Rules, variants: ["classique", "indiscret"], seats: { min: 1, max: 30, fill: 3 },
  setup(o, r, b) { const n = o.short ? o.rules.shortAvis : o.rules.avis; return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, DONNEES + 1, r), cas: r.shuffle(range(DOSSIERS.length)).slice(0, n).map((d) => cas(d, r)), b: o.seats.map(() => ({ k: 0, vues: o.variant === "indiscret" ? [r.int(0, DONNEES - 1)] : [], justes: 0, pts: 0, avis: [] })) }; },
  active: (s, i) => s.b[i]!.k < s.cas.length,
  check(s, i, raw) { if (field(raw, "tranche") !== undefined) return { tranche: nombre(raw, "tranche", 0, CHOIX - 1) }; const demande = nombre(raw, "demande", 0, DONNEES - 1); if (s.b[i]!.vues.includes(demande)) throw new RuleError("donnee-connue"); return { demande }; },
  demand: (s, _i, c) => ({ topic: s.topics["demande" in c ? c.demande : DONNEES]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.b[i]!, c = s.cas[me.k]!, u = DOSSIERS[c.d]!.utiles.filter((x) => !me.vues.includes(x)), presse = s.rounds - s.round < (s.cas.length - me.k) * 2;
    if (!u.length) return { tranche: r.next() < 0.55 + s.ia[i]! * 0.45 ? c.bon : r.int(0, CHOIX - 1) }; if (presse && r.next() < 0.5) return { tranche: r.next() < 0.5 ? c.bon : r.int(0, CHOIX - 1) };
    const inutiles = range(DONNEES).filter((x) => !me.vues.includes(x) && !u.includes(x)); return { demande: inutiles.length && r.next() > 0.35 + s.ia[i]! * 0.6 ? r.pick(inutiles) : r.pick(u) };
  },
  play(s, coups, r, ev, last) {
    for (const { seat, c } of coups) {
      const me = s.b[seat]!; if ("demande" in c) { me.vues = [...me.vues, c.demande].sort((a, b) => a - b); ev.push({ k: "donnee", s: seat, t: c.demande }); continue; }
      const x = s.cas[me.k]!, ok = c.tranche === x.bon; me.avis.push({ d: x.d, dit: c.tranche, bon: x.bon, n: me.vues.length }); if (ok) { me.justes++; me.pts += prix(s.r, me.vues.length); }
      ev.push({ k: ok ? "avis-juste" : "avis-faux", s: seat, t: x.bon, n: ok ? prix(s.r, me.vues.length) : 0 }); me.k++; me.vues = s.variant === "indiscret" ? [r.int(0, DONNEES - 1)] : [];
    }
    if (!last && s.b.some((x) => x.k < s.cas.length)) return null;
    const need = Math.ceil(s.cas.length / 2); return bilan(s, { reason: s.b.some((x) => x.justes >= need) ? "reine-conseillee" : "reine-hesite", won: (i) => s.b[i]!.justes >= need, scores: s.b.map((x) => x.pts) });
  },
  view(s, i) {
    const me = s.b[i ?? 0]!, c = s.cas[Math.min(me.k, s.cas.length - 1)]!, fini = me.k >= s.cas.length;
    return { avis: Math.min(me.k + 1, s.cas.length), avisMax: s.cas.length, dossier: c.d, donnees: range(DONNEES).map((k) => (i !== null && (me.vues.includes(k) || fini || s.over) ? c.x.map((x) => x[k]!) : null)), sujets: s.topics.map(sujet), vaut: prix(s.r, me.vues.length), passes: i === null ? [] : me.avis.map((x) => ({ ...x })), joueurs: s.b.map((x) => ({ fait: x.k, pts: x.pts, vues: x.vues.length })), fini };
  },
});
