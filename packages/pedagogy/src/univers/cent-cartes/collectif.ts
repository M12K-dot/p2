import { clamp } from "../moteur";
import { bilan, defiToucher, entier, hasard, jeu, manches, piocher, rang, reg, regarde, z, type Socle } from "./commun";
import type { Defi } from "./defis";

const Rules = z.object({ ...manches(6, 4), look: reg(3, 20, 6), each: reg(2, 4, 3), share: reg(10, 100, 42) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; secteurs: number; lampes: number; but: number; apport: number[]; derniers: boolean[] }; type C = { secteur: number };
export type CollectifView = { secteurs: number; chacun: number; lampes: number; but: number; apport: number[]; besoin: number; derniers: boolean[] };
/** Réussites qu'il faut pour allumer un secteur. Un raté n'en demande jamais une de plus. */
const besoin = (s: S) => Math.max(1, Math.floor(s.bots.length / (2 * s.secteurs)));

/** Le Mémo collectif : chacun retient un morceau du plateau ; la salle a besoin de tous les morceaux. */
export const collectif = jeu<S, C, CollectifView, R>({
  rules: Rules, variants: ["partage", "tournant"], seats: { min: 1, max: 40, fill: 4 }, camp: () => 0, shares: () => true,
  cartes: ({ rules, short }) => ({ paires: 16 + 4 * (short ? rules.shortRounds : rules.rounds) }),
  setup(o, _r, b) { const n = o.seats.length, secteurs = clamp(n >= 12 ? 6 : n, 2, n >= 12 ? 6 : 4), rounds = o.short ? o.rules.shortRounds : o.rules.rounds; return { ...b, rules: o.rules, rounds, secteurs, lampes: 0, but: Math.max(2, Math.ceil((rounds * secteurs * o.rules.share) / 100)), apport: o.seats.map(() => 0), derniers: [] }; },
  // variante « tournant » : le serveur donne un autre secteur à chaque manche
  check: (s, i, raw) => ({ secteur: s.variant === "tournant" ? (i + s.round) % s.secteurs : entier(raw, "secteur", 0, s.secteurs - 1) }),
  defi(s, i, c): Defi {
    const e = s.rules.each, plateau = piocher(s, hasard(s, "collectif"), e * s.secteurs, Math.min(6, s.secteurs), { max: 42 }), r = hasard(s, "collectif", c.secteur, i), ici = rang(e).map((k) => c.secteur * e + k).filter((k) => k < plateau.length), lues = r.shuffle(ici).slice(0, 2), cibles = lues.map((k) => plateau[k]!);
    return { ...defiToucher(s, r, cibles, cibles.length, { melange: false }), regard: { cartes: plateau.map((x, k) => (ici.includes(k) ? x.carte : "")), ms: regarde(s, s.rules.look) }, table: plateau.map(() => ""), attendu: lues };
  },
  bot: (s, i) => ({ secteur: (i + s.round) % s.secteurs }),
  joue(s, coups, _r, ev) {
    const ok = rang(s.secteurs).map((k) => coups.filter((c) => c.ok && c.c.secteur === k));
    s.derniers = ok.map((l) => l.length >= besoin(s));
    ok.forEach((l, k) => { for (const c of l) { s.apport[c.s]! += c.x < 1 ? 1 : 2; ev.push({ k: "retient", s: c.s, t: k }); } });
    const n = s.derniers.filter(Boolean).length; s.lampes += n; s.derniers.forEach((x, k) => { if (x) ev.push({ k: "secteur", t: k }); }); if (n) ev.push({ k: n === s.secteurs ? "plein" : "lampes", n, t: s.lampes });
  },
  finie: (s) => s.lampes >= s.but,
  bilan: (s) => { const ok = s.lampes >= s.but; return bilan(s, { reason: ok ? "memoire" : "memoire-perdue", scores: s.apport, won: () => ok, exploit: () => s.round < s.rounds }); },
  view: (s) => ({ secteurs: s.secteurs, chacun: s.rules.each, lampes: s.lampes, but: s.but, apport: s.apport, besoin: besoin(s), derniers: s.derniers }),
});
