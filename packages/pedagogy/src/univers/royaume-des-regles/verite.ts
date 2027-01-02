/**
 * La Double vérité. Un couloir de salles, deux portes à chaque fois, et deux phrases qui se contredisent.
 *
 * Toute la table avance ensemble. Chacun désigne la porte qui dit vrai, et peut jurer : sa voix compte double,
 * mais la question est plus dure. Seules les voix de ceux qui ont réussi leur question comptent. La bonne
 * porte mène à la salle suivante ; la mauvaise fait tourner en rond et mange une manche.
 */
import { RuleError, levelOf, sum } from "../moteur";
import { bilan, facile, mode, nombre, oui, sujetDe, z, type Base } from "./commun";

const Rules = z.object({ rounds: z.int().min(3).max(18).default(10), shortRounds: z.int().min(2).max(12).default(7), salles: z.int().min(2).max(12).default(5), shortSalles: z.int().min(1).max(9).default(3), voix: z.int().min(1).max(20).default(4), jure: z.int().min(0).max(10).default(2) });
type R = z.infer<typeof Rules>;
type Salle = { subject: string; topic: string; ask: string; dit: string; portes: [string, string]; vraie: 0 | 1; id: string | null };
export type VeriteState = Base & { r: R; but: number; cartes: Salle[]; ouvertes: number; pts: number[]; traces: { porte: 0 | 1 | null; vraie: 0 | 1 }[] };
export type VeriteChoice = { porte: 0 | 1; jure: boolean };
export type VeriteView = { but: number; ouvertes: number; carte: Omit<Salle, "vraie" | "id">; passee: { dit: string; vrai: string; ouverte: boolean } | null; pts: number[]; traces: { porte: 0 | 1 | null; vraie: 0 | 1 }[] };

export const verite = mode<VeriteState, VeriteChoice, VeriteView, R>({
  camp: "table", rules: Rules, variants: ["classique", "murmures"], seats: { min: 1, max: 40, fill: 3 },
  facts: (o) => (o.short ? o.rules.shortRounds : o.rules.rounds),
  setup(o, r, b) {
    const rounds = o.short ? o.rules.shortRounds : o.rules.rounds, but = Math.min(rounds, o.short ? o.rules.shortSalles : o.rules.salles); if (!o.facts || o.facts.length < rounds) throw new RuleError("sans-affirmation");
    const cartes = o.facts.slice(0, rounds).map((f): Salle => { const vraie = r.int(0, 1) as 0 | 1, faux = r.pick(f.wrong); return { subject: f.subject, topic: f.topic, ask: f.ask, dit: f.left, portes: vraie ? [faux, f.right] : [f.right, faux], vraie, id: sujetDe(f, o.topics) }; });
    return { ...b, r: o.rules, rounds, but, cartes, ouvertes: 0, pts: o.seats.map(() => 0), traces: [] };
  },
  // « murmures » : on voit où penchent les autres avant de décider
  shares: (s) => s.variant === "murmures",
  check: (_s, _i, raw) => ({ porte: nombre(raw, "porte", 0, 1) as 0 | 1, jure: oui(raw, "jure") }),
  demand: (s, _i, c) => ({ topic: s.cartes[s.round - 1]!.id, difficulty: levelOf(s.base + Number(c.jure)) }),
  bot(s, i, r) { const v = s.cartes[s.round - 1]!.vraie, sait = facile(0.5 + s.ia[i]! * 0.42, r); return { porte: (sait ? v : 1 - v) as 0 | 1, jure: r.next() < s.ia[i]! - 0.45 }; },
  play(s, coups, _r, ev, last) {
    const c = s.cartes[s.round - 1]!, poids = [0, 1].map((p) => sum(coups.filter((x) => x.c.porte === p).map((x) => (x.c.jure ? 2 : 1))));
    for (const { seat, c: x } of coups) { const ok = x.porte === c.vraie; if (ok) s.pts[seat]! += s.r.voix + (x.jure ? s.r.jure : 0); ev.push({ k: "voix", s: seat, t: x.porte, n: x.jure ? 2 : 1 }); }
    const porte = poids[0] === poids[1] ? null : poids[0]! > poids[1]! ? 0 : 1; s.traces.push({ porte, vraie: c.vraie });
    if (porte === c.vraie) s.ouvertes++; ev.push({ k: porte === null ? "portes-closes" : porte === c.vraie ? "bonne-porte" : "mauvaise-porte", t: porte ?? c.vraie, n: s.ouvertes });
    const gagne = s.ouvertes >= s.but; if (!gagne && !last && s.ouvertes + s.rounds - s.round >= s.but) return null;
    return bilan(s, { reason: gagne ? "sortie-trouvee" : "couloir-sans-fin", won: () => gagne, scores: s.pts });
  },
  view(s) {
    const k = Math.min(s.round, s.rounds) - 1, { vraie: _v, id: _i, ...carte } = s.cartes[k]!, n = s.traces.length, old = n ? s.cartes[n - 1]! : null;
    return { but: s.but, ouvertes: s.ouvertes, carte: { ...carte, portes: [...carte.portes] }, passee: old ? { dit: old.dit, vrai: old.portes[old.vraie], ouverte: s.traces[n - 1]!.porte === old.vraie } : null, pts: [...s.pts], traces: s.traces.map((x) => ({ ...x })) };
  },
});
