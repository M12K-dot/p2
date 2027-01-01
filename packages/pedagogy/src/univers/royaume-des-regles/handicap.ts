/**
 * La Partie à handicap. Une course où mener oblige.
 *
 * À chaque manche, chacun choisit un sujet et une allure : plus on vise loin, plus la question est dure. Qui
 * est en tête doit accepter une charge parmi trois. Réussir sous la charge donne du panache, qui compte
 * autant que les cases. Accepter son handicap est donc un honneur, pas une punition.
 */
import { RuleError, drawTopics, field, levelOf, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilan, mode, nombre, parmi, sujet, tiers, z, type Base, type Sujet } from "./commun";
import { CHARGES, PAS, type Charge } from "./listes";

const Rules = z.object({ rounds: z.int().min(3).max(18).default(11), shortRounds: z.int().min(2).max(12).default(7), piste: z.int().min(6).max(60).default(24), shortPiste: z.int().min(4).max(40).default(15), panache: z.int().min(0).max(8).default(2) });
type R = z.infer<typeof Rules>;
type Coureur = { at: number; panache: number; charge: Charge | null };
export type HandicapState = Base & { r: R; piste: number; topics: Topic[]; impose: number; offres: Charge[]; c: Coureur[] };
export type HandicapChoice = { t: number; a: number; charge?: Charge };
export type HandicapView = { piste: number; sujets: Sujet[]; impose: number; offres: Charge[]; tete: number[]; coureurs: { at: number; panache: number; charge: Charge | null }[] };
/** Ceux qui mènent. Personne tant que tout le monde est au même point. */
export const tete = (s: HandicapState): number[] => { const top = Math.max(...s.c.map((x) => x.at)); return s.c.length > 1 && s.c.some((x) => x.at < top) ? s.c.flatMap((x, i) => (x.at === top ? [i] : [])) : []; };
const sujets = (s: HandicapState) => [0, 1, 2].map((k) => s.topics[((s.round - 1) * 3 + k) % s.topics.length]!);
const offre = (r: Rng) => r.shuffle(CHARGES).slice(0, 3);

export const handicap = mode<HandicapState, HandicapChoice, HandicapView, R>({
  rules: Rules, variants: ["classique", "honneur"], seats: { min: 2, max: 24, fill: 4 },
  setup: (o, r, b) => ({ ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, piste: o.short ? o.rules.shortPiste : o.rules.piste, topics: drawTopics(o.topics, Math.max(3, Math.min(9, o.topics.length)), r), impose: r.int(0, 2), offres: offre(r), c: o.seats.map(() => ({ at: 0, panache: 0, charge: null })) }),
  check(s, i, raw) {
    const c = { t: nombre(raw, "t", 0, 2), a: nombre(raw, "a", 0, PAS.length - 1) }, mene = tete(s).includes(i), veut = field(raw, "charge") !== undefined && field(raw, "charge") !== null;
    if (mene && !veut) throw new RuleError("charge-due"); if (!veut) return c;
    // « honneur » : tout le monde peut prendre une charge
    if (!mene && s.variant !== "honneur") throw new RuleError("sans-charge"); const charge = parmi(raw, "charge", s.offres); return { ...c, charge, t: charge === "brouillard" ? s.impose : c.t };
  },
  demand: (s, _i, c) => ({ topic: sujets(s)[c.t]!.id, difficulty: levelOf(s.base - 1 + c.a + (c.charge === "sommet" ? 1 : 0)) }),
  bot(s, i, r) {
    const a = r.next() < s.ia[i]! - 0.25 ? r.int(1, 2) : r.int(0, 1), c = { t: r.int(0, 2), a };
    return tete(s).includes(i) || (s.variant === "honneur" && r.next() < 0.35) ? { ...c, charge: r.pick(s.offres) } : c;
  },
  play(s, coups, r, ev, last) {
    for (const x of s.c) x.charge = null;
    for (const { seat, c, net } of coups) {
      const me = s.c[seat]!; let n: number = PAS[c.a]!; if (c.charge === "plomb") n--; if (c.charge === "sans-indice" && !net) n = 1;
      me.at = Math.min(s.piste, me.at + n); me.charge = c.charge ?? null; ev.push({ k: "avance", s: seat, n, t: me.at, ...(c.charge ? { x: c.charge } : {}) }); if (c.charge) { me.panache += s.r.panache; ev.push({ k: "panache", s: seat, n: s.r.panache }); }
    }
    const fin = s.c.some((x) => x.at >= s.piste); for (const [i, x] of s.c.entries()) if (x.at >= s.piste) ev.push({ k: "arrive", s: i });
    if (!fin && !last) { s.offres = offre(r); s.impose = r.int(0, 2); return null; }
    const pts = s.c.map((x) => x.at + x.panache); return bilan(s, { reason: fin ? "ligne-passee" : "course-arretee", won: tiers(pts), scores: pts });
  },
  view: (s) => ({ piste: s.piste, sujets: sujets(s).map(sujet), impose: s.impose, offres: [...s.offres], tete: s.over ? [] : tete(s), coureurs: s.c.map((x) => ({ ...x })) }),
});
