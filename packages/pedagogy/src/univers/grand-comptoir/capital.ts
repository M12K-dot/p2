/**
 * Le Capital initial. Tout le monde part avec la même bourse et place ce qu'il sait.
 *
 * Quatre étals, un sujet chacun. À chaque manche on place une somme sur un étal et l'on répond dans son
 * sujet. Juste : la somme rapporte, et l'étal monte d'un étage, donc rapportera plus la prochaine fois.
 * Faux : on perd la moitié de ce qu'on a placé, rien d'autre. Plus un étal est haut, plus sa question est
 * dure. À la cloche, chaque étal ouvert vaut une prime : se spécialiser paie vite, se diversifier paie à la fin.
 */
import { RuleError, clamp, drawTopics, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, paie, rang, sujet, z, type Socle, type Sujet } from "./commun";
import { PLACES } from "./listes";

const Rules = z.object({ rounds: z.int().min(4).max(12).default(8), shortRounds: z.int().min(3).max(8).default(5), depart: z.int().min(50).max(200).default(100), taux: z.int().min(10).max(100).default(40), etage: z.int().min(5).max(60).default(20), perte: z.int().min(0).max(100).default(50), prime: z.int().min(0).max(60).default(15), vogue: z.number().min(1).max(3).default(1.5) });
type R = z.infer<typeof Rules>;
const HAUT = 3;
type S = Socle & { r: R; etals: Topic[]; vogue: number | null; bourse: number[]; niveaux: number[][] };
export type CapitalChoice = { etal: number; place: number };
export type CapitalView = { round: number; rounds: number; bourse: number; prime: number; etals: (Sujet & { niveau: number; taux: number; vogue: boolean })[]; joueurs: { bourse: number; niveaux: number[] }[] };
const taux = (s: S, i: number, e: number) => Math.round((s.r.taux + s.r.etage * s.niveaux[i]![e]!) * (s.vogue === e ? s.r.vogue : 1));

export const capital = jeu<S, CapitalChoice, CapitalView, R>({
  rules: Rules, variants: ["classique", "vogue"], seats: { min: 1, max: 40, fill: 5 },
  setup: (o, r, b) => ({ ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, etals: drawTopics(o.topics, 4, r), vogue: o.variant === "vogue" ? r.int(0, 3) : null, bourse: o.seats.map(() => o.rules.depart), niveaux: o.seats.map(() => [0, 0, 0, 0]) }),
  check(s, i, raw) { const etal = entier(raw, "etal", 0, 3), place = entier(raw, "place", 1, 50); if (!PLACES.includes(place as 10)) throw new RuleError("invalide"); if (place > s.bourse[i]! && place > PLACES[0]) throw new RuleError("trop-cher"); return { etal, place }; },
  demand: (s, i, c) => ({ topic: s.etals[c.etal]!.id, difficulty: cran(s.base, s.niveaux[i]![c.etal]! >= 2 ? 1 : 0) }),
  bot(s, i, r) { const fav = rang(4).sort((a, b) => taux(s, i, b) - taux(s, i, a) || a - b), etal = r.next() < 0.6 ? fav[0]! : r.int(0, 3), can = PLACES.filter((p) => p <= s.bourse[i]!); return { etal, place: r.next() < 0.6 ? can.at(-1) ?? PLACES[0] : can.length ? r.pick(can) : PLACES[0] }; },
  joue(s, coups, _r, ev) {
    for (const { s: i, c, ok, x } of coups) {
      if (!ok) { const n = Math.min(s.bourse[i]!, Math.round((c.place * s.r.perte) / 100)); s.bourse[i]! -= n; ev.push({ k: "place-perdue", s: i, t: c.etal, n }); continue; }
      const n = paie((c.place * taux(s, i, c.etal)) / 100, { x }); s.bourse[i]! += n; ev.push({ k: "rapporte", s: i, t: c.etal, n });
      if (s.niveaux[i]![c.etal]! < HAUT) ev.push({ k: "etage", s: i, t: c.etal, n: ++s.niveaux[i]![c.etal]! });
    }
  },
  suite(s, r) { if (s.vogue !== null) s.vogue = r.pick(rang(4).filter((x) => x !== s.vogue)); },
  bilan: (s) => bilan(s, { reason: "cloche", scores: s.bourse.map((b, i) => b + s.r.prime * s.niveaux[i]!.filter(Boolean).length), exploit: (i) => s.bourse[i]! >= 2 * s.r.depart }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, bourse: i === null ? 0 : s.bourse[i]!, prime: s.r.prime, etals: s.etals.map((t, e) => ({ ...sujet(t), niveau: i === null ? 0 : s.niveaux[i]![e]!, taux: i === null ? s.r.taux : clamp(taux(s, i, e), 0, 999), vogue: s.vogue === e })), joueurs: s.bourse.map((bourse, k) => ({ bourse, niveaux: [...s.niveaux[k]!] })) }),
});
