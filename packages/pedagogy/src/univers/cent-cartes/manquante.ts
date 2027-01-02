import { entier, bilan, defiToucher, hasard, jeu, manches, paie, piocher, refDe, reg, regarde, retenir, ligne, z, type Socle } from "./commun";
import type { Defi } from "./defis";

/** Trois plateaux : plus il y a de cartes, plus la disparue est dure à nommer. */
export const PLATEAUX = [5, 7, 9] as const;
const Rules = z.object({ ...manches(6, 4), look: reg(3, 20, 7), small: reg(1, 20, 2), mid: reg(1, 20, 4), big: reg(1, 20, 6), pair: reg(0, 20, 2) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; score: number[] }; type C = { taille: number };
export type ManquanteView = { score: number[]; plateaux: { cartes: number; points: number }[]; deux: boolean };
const points = (s: S, t: number) => [s.rules.small, s.rules.mid, s.rules.big][t]! + (s.variant === "deux" ? s.rules.pair : 0);

/** La Carte manquante : on regarde le plateau, une carte s'envole, on dit laquelle par sa lecture. */
export const manquante = jeu<S, C, ManquanteView, R>({
  rules: Rules, variants: ["une", "deux"], seats: { min: 1, max: 40, fill: 6 },
  cartes: ({ rules, short }) => ({ paires: 14 + (short ? rules.shortRounds : rules.rounds) * 2 }),
  setup: (o, _r, b) => ({ ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, score: o.seats.map(() => 0) }),
  check: (_s, _i, raw) => ({ taille: entier(raw, "taille", 0, 2) }),
  dur: (c) => (c.taille === 2 ? 1 : c.taille === 0 ? -1 : 0),
  defi(s, _i, c): Defi {
    const r = hasard(s, "manquante", c.taille), n = PLATEAUX[c.taille]!, k = s.variant === "deux" ? 2 : 1, poses = piocher(s, r, n + 2, k, { max: 56 }), la = poses.slice(0, Math.max(k + 2, poses.length - 2)), jamais = poses.slice(la.length), parties = la.slice(0, k), restees = la.slice(k);
    // des lectures jamais posées parmi les propositions : l'élimination ne suffit pas, il faut avoir regardé
    const choix = r.shuffle([...parties, ...r.shuffle(restees).slice(0, 2), ...jamais]);
    return { ...defiToucher(s, r, parties, k), ref: refDe(s, parties[0]!.f), regard: { cartes: r.shuffle(la).map((x) => x.carte), ms: regarde(s, s.rules.look * (0.6 + n / 14)) }, reste: r.shuffle(restees).map((x) => x.carte), table: choix.map((x) => x.lu), lectures: parties.map(() => ({ lu: "", ctx: null })), attendu: parties.map((x) => choix.indexOf(x)), ...(k > 1 ? { libre: true as const } : {}), correction: parties.map(ligne), retenir: retenir(s, parties[0]!.f) };
  },
  bot: (s, i, r) => ({ taille: r.next() < s.skill[i]! - 0.25 ? 2 : r.next() < 0.6 ? 1 : 0 }),
  joue(s, coups, _r, ev) { for (const c of coups) if (c.ok) { const n = paie(points(s, c.c.taille), c); s.score[c.s]! += n; ev.push({ k: "nommee", s: c.s, n, t: c.c.taille, x: c.defi!.correction[0]! }); } },
  bilan: (s) => bilan(s, { reason: "total", scores: s.score }),
  view: (s) => ({ score: s.score, plateaux: PLATEAUX.map((cartes, t) => ({ cartes, points: points(s, t) })), deux: s.variant === "deux" }),
});
