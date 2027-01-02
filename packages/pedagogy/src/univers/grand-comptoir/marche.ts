/**
 * Le Marché fluctuant. Cinq matières, cinq cours, et ce sont les réponses de toute la salle qui les font bouger.
 *
 * On apporte une caisse d'une matière en répondant dans cette matière. Vendue tout de suite, elle se paie au
 * cours du moment. Gardée au dépôt, elle attend un meilleur jour : la prochaine vente de cette matière emporte
 * tout le stock. Ce qui se vend beaucoup baisse. Ce que personne ne vend devient rare
 * et monte. À la cloche, ce qui dort au dépôt part à moitié prix.
 */
import { RuleError, clamp, drawTopics, type Topic } from "../moteur";
import { bilan, entier, jeu, oui, paie, rang, sujet, z, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(4).max(14).default(9), shortRounds: z.int().min(3).max(9).default(6), cours: z.int().min(8).max(60).default(20), chute: z.int().min(1).max(20).default(4), rarete: z.int().min(0).max(20).default(4), plancher: z.int().min(1).max(30).default(6), plafond: z.int().min(30).max(200).default(60), depot: z.int().min(0).max(6).default(3), caravane: z.number().min(1).max(3).default(1.6) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; etals: Topic[]; cours: number[]; histoire: number[][]; bourse: number[]; stock: number[][]; coup: number[]; /** Matière que la caravane achètera plus cher à la prochaine manche. */ caravane: number | null; suivante: number | null };
export type MarcheChoice = { t: number; garde: boolean };
export type MarcheView = { round: number; rounds: number; bourse: number; depot: number; caravane: number | null; suivante: number | null; etals: (Sujet & { cours: number; prix: number; histoire: number[]; stock: number })[]; joueurs: { bourse: number; stock: number }[] };
const prix = (s: S, t: number) => Math.round(s.cours[t]! * (s.caravane === t ? s.r.caravane : 1));

export const marche = jeu<S, MarcheChoice, MarcheView, R>({
  rules: Rules, variants: ["classique", "caravanes"], seats: { min: 1, max: 40, fill: 6 },
  setup(o, r, b) { const c = rang(5).map(() => o.rules.cours + r.int(-4, 4)); return { ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, etals: drawTopics(o.topics, 5, r), cours: c, histoire: c.map((x) => [x]), bourse: o.seats.map(() => 0), stock: o.seats.map(() => rang(5).map(() => 0)), coup: o.seats.map(() => 0), caravane: null, suivante: o.variant === "caravanes" ? r.int(0, 4) : null }; },
  check(s, i, raw) { const t = entier(raw, "t", 0, 4), garde = oui(raw, "garde"); if (garde && s.stock[i]![t]! >= s.r.depot) throw new RuleError("depot-plein"); if (garde && s.round >= s.rounds) throw new RuleError("derniere-vente"); return { t, garde }; },
  demand: (s, _i, c) => ({ topic: s.etals[c.t]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const worth = (t: number) => prix(s, t) * (1 + s.stock[i]![t]!), best = rang(5).sort((a, b) => worth(b) - worth(a) || a - b), t = r.next() < 0.45 ? best[0]! : r.next() < 0.6 ? best[1]! : r.int(0, 4);
    return { t, garde: s.round < s.rounds - 1 && s.stock[i]![t]! < s.r.depot && s.cours[t]! < s.r.cours && r.next() < 0.5 };
  },
  joue(s, coups, _r, ev) {
    const n = s.bourse.length, vendu = rang(5).map(() => 0);
    for (const c of coups) {
      const { t, garde } = c.c;
      if (!c.ok) { ev.push({ k: "caisse-fermee", s: c.s, t }); continue; }
      if (garde) { s.stock[c.s]![t]!++; ev.push({ k: "depose", s: c.s, t, n: s.stock[c.s]![t]! }); continue; }
      const lots = 1 + s.stock[c.s]![t]!, gain = paie(prix(s, t), c) + prix(s, t) * (lots - 1); s.stock[c.s]![t] = 0; s.bourse[c.s]! += gain; s.coup[c.s] = Math.max(s.coup[c.s]!, lots); vendu[t]! += lots; ev.push({ k: "vend", s: c.s, t, n: gain, x: String(lots) });
    }
    const k = 5 / Math.max(5, n);
    s.cours = s.cours.map((x, t) => { const y = clamp(Math.round(x - s.r.chute * vendu[t]! * k + (vendu[t] ? 0 : s.r.rarete)), s.r.plancher, s.r.plafond); if (y !== x) ev.push({ k: y > x ? "monte" : "baisse", t, n: y }); s.histoire[t]!.push(y); return y; });
  },
  suite(s, r) { if (s.variant === "caravanes") { s.caravane = s.suivante; s.suivante = r.pick(rang(5).filter((x) => x !== s.caravane)); } },
  bilan: (s) => bilan(s, { reason: "criee", scores: s.bourse.map((b, i) => b + (s.bien[i] ? Math.round(s.stock[i]!.reduce((a, q, t) => a + q * s.cours[t]!, 0) / 2) : 0)), exploit: (i) => s.coup[i]! >= 3 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, bourse: i === null ? 0 : s.bourse[i]!, depot: s.r.depot, caravane: s.caravane, suivante: s.suivante, etals: s.etals.map((x, t) => ({ ...sujet(x), cours: s.cours[t]!, prix: prix(s, t), histoire: [...s.histoire[t]!], stock: i === null ? 0 : s.stock[i]![t]! })), joueurs: s.bourse.map((bourse, k) => ({ bourse, stock: s.stock[k]!.reduce((a, b) => a + b, 0) })) }),
});
