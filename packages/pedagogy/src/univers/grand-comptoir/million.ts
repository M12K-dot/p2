/**
 * La Course au million. Une tour, des paliers, et tout le monde part du rez-de-chaussée.
 *
 * On monte d'un palier ou de deux ; deux paliers, question plus dure. Une erreur ramène au dernier palier
 * verrouillé, et nulle part ailleurs. Verrouiller prend une manche et demande une question facile. Le premier
 * au million arrête la course à la fin de la manche. Sinon, à la cloche, le plus haut l'emporte.
 */
import { RuleError, drawTopics, field, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, rang, sujet, z, type Socle, type Sujet } from "./commun";

/** La valeur de chaque palier, partie complète puis partie courte. */
export const PALIERS = [[0, 1_000, 5_000, 10_000, 25_000, 50_000, 100_000, 200_000, 350_000, 600_000, 1_000_000], [0, 1_000, 10_000, 50_000, 150_000, 400_000, 1_000_000]] as const;
/** Paliers verrouillés d'office dans la variante « paliers ». */
export const FIXES = [[3, 6], [2, 4]] as const;
const Rules = z.object({ rounds: z.int().min(6).max(18).default(11), shortRounds: z.int().min(4).max(12).default(7), haut: z.int().min(1).max(10).default(7) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; court: 0 | 1; sujets: Topic[]; ou: number[]; sur: number[]; chutes: number[] };
export type MillionChoice = { monte: 1 | 2 } | { verrou: true };
export type MillionView = { round: number; rounds: number; paliers: readonly number[]; fixes: readonly number[]; ou: number; sur: number; sujets: Sujet[]; dur: [number, number, number]; joueurs: { ou: number; sur: number }[] };
const haut = (s: S) => PALIERS[s.court]!.length - 1, fixes = (s: S): readonly number[] => (s.variant === "paliers" ? FIXES[s.court]! : []);
const dur = (s: S, i: number, k: number) => cran(s.base, k - 1 + (s.ou[i]! + k > Math.round((s.r.haut * haut(s)) / 10) ? 1 : 0));

export const million = jeu<S, MillionChoice, MillionView, R>({
  rules: Rules, variants: ["classique", "paliers"], seats: { min: 1, max: 40, fill: 3 },
  setup: (o, r, b) => ({ ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, court: o.short ? 1 : 0, sujets: drawTopics(o.topics, 3 * 6, r), ou: o.seats.map(() => 0), sur: o.seats.map(() => 0), chutes: o.seats.map(() => 0) }),
  check(s, i, raw) { if (field(raw, "verrou") === true) { if (s.ou[i]! <= s.sur[i]!) throw new RuleError("deja-verrouille"); return { verrou: true }; } const monte = entier(raw, "monte", 1, 2) as 1 | 2; if (s.ou[i]! + monte > haut(s)) throw new RuleError("tour-trop-haute"); return { monte }; },
  demand(s, i, c) { const t = (k: number) => s.sujets[(3 * (s.round - 1) + k) % s.sujets.length]!.id; return "monte" in c ? { topic: t(c.monte - 1), difficulty: dur(s, i, c.monte) } : { topic: t(2), difficulty: cran(s.base, -1) }; },
  bot(s, i, r) { const risk = s.ou[i]! - s.sur[i]!; if (risk >= 2 && r.next() < 0.22 * risk && s.ou[i]! < haut(s) - 1) return { verrou: true }; return { monte: s.ou[i]! + 2 <= haut(s) && r.next() < 0.35 ? 2 : 1 }; },
  joue(s, coups, _r, ev) {
    for (const c of coups) {
      const i = c.s;
      if ("verrou" in c.c) { if (c.ok) { s.sur[i] = s.ou[i]!; ev.push({ k: "verrou", s: i, t: s.ou[i]! }); } else ev.push({ k: "verrou-grippe", s: i }); continue; }
      if (!c.ok) { const n = s.ou[i]! - s.sur[i]!; s.ou[i] = s.sur[i]!; if (n) s.chutes[i]!++; ev.push({ k: n ? "retombe" : "marche-ratee", s: i, n, t: s.sur[i]! }); continue; }
      s.ou[i]! += c.c.monte; ev.push({ k: "monte-palier", s: i, n: c.c.monte, t: s.ou[i]! });
      const f = fixes(s).filter((x) => x <= s.ou[i]! && x > s.sur[i]!).at(-1); if (f !== undefined) { s.sur[i] = f; ev.push({ k: "verrou", s: i, t: f }); }
      if (s.ou[i] === haut(s)) ev.push({ k: "million", s: i });
    }
  },
  finie: (s) => s.ou.some((x) => x >= haut(s)),
  bilan: (s) => bilan(s, { reason: s.ou.some((x) => x >= haut(s)) ? "million" : "cloche-tour", scores: s.ou.map((x) => PALIERS[s.court]![x]!), won: (i) => s.ou[i]! > 0 && s.ou.every((x) => x <= s.ou[i]!), exploit: (i) => s.ou[i]! >= haut(s) && s.chutes[i] === 0 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, paliers: PALIERS[s.court]!, fixes: fixes(s), ou: i === null ? 0 : s.ou[i]!, sur: i === null ? 0 : s.sur[i]!, sujets: rang(3).map((k) => sujet(s.sujets[(3 * (s.round - 1) + k) % s.sujets.length]!)), dur: i === null ? [s.base, s.base, s.base] : [dur(s, i, 1), dur(s, i, 2), cran(s.base, -1)], joueurs: s.ou.map((ou, k) => ({ ou, sur: s.sur[k]! })) }),
});
