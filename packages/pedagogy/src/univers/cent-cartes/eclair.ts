import { RuleError } from "../moteur";
import { bilan, defiToucher, entier, hasard, jeu, manches, piocher, rang, reg, regarde, z, type Socle } from "./commun";
import type { Defi } from "./defis";
import type { Pose } from "./paquet";

/** Trois regards, en secondes de sablier. */
export const REGARDS = [4, 7, 12] as const;
const Rules = z.object({ ...manches(7, 5), cards: reg(6, 12, 12), shortCards: reg(4, 12, 8), sand: reg(10, 200, 46), shortSand: reg(10, 200, 32), clues: reg(1, 4, 3) });
type R = z.infer<typeof Rules>; type S = Socle & { rules: R; plateau: Pose[]; tourne: boolean[][]; sable: number[] }; type C = { regard: number };
export type EclairView = { cartes: number; /** Cartes retournées, par joueur. */ ouvertes: number[]; /** Mon plateau : le texte d'une carte retournée, null sinon. */ mien: (string | null)[]; sable: number; regards: readonly number[] };
const ouvertes = (s: S) => s.tourne.map((x) => x.filter(Boolean).length);

/** La Mémoire éclair : son propre plateau, montré puis retourné. On gagne quand toutes ses cartes sont ouvertes. */
export const eclair = jeu<S, C, EclairView, R>({
  rules: Rules, variants: ["sablier", "fixe"], seats: { min: 1, max: 40, fill: 5 },
  cartes: () => ({ paires: 26 }),
  setup(o, r, b) { const n = o.short ? o.rules.shortCards : o.rules.cards, s = { ...b, rules: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds }, plateau = r.shuffle(piocher(s, r, n, Math.ceil(n / 2), { max: 42 })); return { ...s, plateau, tourne: o.seats.map(() => plateau.map(() => false)), sable: o.seats.map(() => (o.short ? o.rules.shortSand : o.rules.sand)) }; },
  active: (s, i) => s.tourne[i]!.some((x) => !x),
  check(s, i, raw) { const regard = entier(raw, "regard", 0, 2); if (s.variant === "fixe" && regard !== 1) throw new RuleError("regard-fixe"); if (s.variant !== "fixe" && regard > 0 && REGARDS[regard]! > s.sable[i]!) throw new RuleError("plus-de-sable"); return { regard }; },
  dur: (c) => (c.regard === 0 ? 1 : c.regard === 2 ? -1 : 0),
  defi(s, i, c): Defi {
    const r = hasard(s, "eclair", i), ici = s.tourne[i]!, libres = r.shuffle(rang(s.plateau.length).filter((k) => !ici[k])), lues = libres.slice(0, s.rules.clues), cibles = lues.map((k) => s.plateau[k]!);
    return { ...defiToucher(s, r, cibles, cibles.length, { melange: false }), regard: { cartes: s.plateau.map((x) => x.carte), ms: regarde(s, REGARDS[c.regard]!) }, table: s.plateau.map((x, k) => (ici[k] ? x.carte : "")), attendu: lues };
  },
  bot: (s, i, r) => { const k = s.variant === "fixe" ? 1 : r.int(0, 2); return { regard: s.variant !== "fixe" && k > 0 && REGARDS[k]! > s.sable[i]! ? 0 : k }; },
  joue(s, coups, _r, ev) {
    for (const c of coups) {
      if (s.variant !== "fixe") s.sable[c.s] = Math.max(0, s.sable[c.s]! - REGARDS[c.c.regard]!);
      // après avoir revu les cartes, une seule s'ouvre de moins ; jamais zéro
      if (c.ok) { const a = c.defi!.attendu.filter((_, k) => c.justes[k]), garde = c.x < 1 ? a.slice(0, Math.max(1, a.length - 1)) : a; for (const k of garde) s.tourne[c.s]![k] = true; ev.push({ k: "ouvre", s: c.s, n: garde.length, t: ouvertes(s)[c.s]! }); if (s.tourne[c.s]!.every(Boolean)) ev.push({ k: "plateau-ouvert", s: c.s }); }
    }
  },
  finie: (s) => s.tourne.every((x) => x.every(Boolean)),
  bilan: (s) => bilan(s, { reason: s.tourne.some((x) => x.every(Boolean)) ? "plateau" : "sable", scores: ouvertes(s), won: (i) => s.tourne[i]!.every(Boolean), exploit: (i) => s.faits[i] === Math.ceil(s.plateau.length / s.rules.clues) || s.sable[i]! >= 7 }),
  view: (s, i) => ({ cartes: s.plateau.length, ouvertes: ouvertes(s), mien: s.plateau.map((x, k) => (i !== null && s.tourne[i]![k] || s.fini ? x.carte : null)), sable: i === null ? 0 : s.sable[i]!, regards: REGARDS }),
});
