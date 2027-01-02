/**
 * L'Investissement risqué. Trois bateaux à quai, et chacun embarque ses jetons sur l'un d'eux.
 *
 * La barge paie peu, mais toujours. Le voilier porte un trésor, partagé entre ceux qui réussissent : à
 * beaucoup, il ne reste rien. Le grand navire ne part que si assez de monde réussit, et paie alors très
 * bien. Le gain variable ne dépend donc d'aucun hasard : il dépend de ce que les autres choisissent. La
 * mise d'un voyage n'est perdue que par qui rate sa propre question ; si le navire reste à quai, on la reprend.
 */
import { drawTopics, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, paie, rang, sujet, z, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(4).max(12).default(8), shortRounds: z.int().min(3).max(8).default(5), depart: z.int().min(10).max(100).default(40), barge: z.int().min(4).max(60).default(14), voilier: z.int().min(4).max(60).default(13), navire: z.int().min(10).max(120).default(38), equipage: z.number().min(0.2).max(0.9).default(0.34), mise: z.int().min(0).max(20).default(6), vent: z.number().min(1).max(3).default(1.5) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; pool: Topic[]; vent: number; bourse: number[]; journal: { choix: [number, number, number]; justes: [number, number, number] }[]; voyages: number[] };
export type RisqueChoice = { bateau: number };
export type RisqueView = { round: number; rounds: number; bourse: number; mises: [number, number, number]; barge: number; tresor: number; navire: number; equipage: number; /** Bateau poussé par le vent ; null : on ne le voit pas dans la brume. */ vent: number | null; bateaux: Sujet[]; journal: S["journal"]; joueurs: { bourse: number }[] };
const quai = (s: S) => rang(3).map((k) => s.pool[(3 * (s.round - 1) + k) % s.pool.length]!);
const fort = (s: S, k: number, n: number) => Math.round(n * (s.vent === k ? s.r.vent : 1));
const equipage = (s: S) => Math.max(2, Math.ceil(s.bourse.length * s.r.equipage)), tresor = (s: S) => Math.round(s.r.voilier * s.bourse.length);
const mises = (s: S): [number, number, number] => [0, s.r.mise, s.r.mise * 2];

export const risque = jeu<S, RisqueChoice, RisqueView, R>({
  rules: Rules, variants: ["classique", "brume"], seats: { min: 2, max: 40, fill: 6 },
  setup: (o, r, b) => ({ ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, pool: drawTopics(o.topics, 12, r), vent: r.int(0, 2), bourse: o.seats.map(() => o.rules.depart), journal: [], voyages: o.seats.map(() => 0) }),
  check: (_s, _i, raw) => ({ bateau: entier(raw, "bateau", 0, 2) }),
  demand: (s, _i, c) => ({ topic: quai(s)[c.bateau]!.id, difficulty: cran(s.base, c.bateau ? 1 : 0) }),
  bot: (s, _i, r) => ({ bateau: s.variant === "classique" && r.next() < 0.35 ? s.vent : r.pick([0, 0, 1, 1, 2]) }),
  joue(s, coups, _r, ev) {
    const cost = mises(s), good = rang(3).map((k) => coups.filter((c) => c.c.bateau === k && c.ok)), all = rang(3).map((k) => coups.filter((c) => c.c.bateau === k).length), sails = good[2]!.length >= equipage(s);
    s.journal.push({ choix: all as [number, number, number], justes: good.map((g) => g.length) as [number, number, number] }); if (s.journal.length > 4) s.journal.shift();
    ev.push({ k: "vent", t: s.vent });
    for (const c of coups) if (!c.ok) { const n = Math.min(s.bourse[c.s]!, cost[c.c.bateau]!); s.bourse[c.s]! -= n; ev.push({ k: "passe-pas", s: c.s, t: c.c.bateau, n }); }
    if (good[2]!.length && !sails) ev.push({ k: "reste-a-quai", n: good[2]!.length, o: equipage(s) });
    const share = good[1]!.length ? tresor(s) / good[1]!.length : 0;
    for (const k of rang(3)) for (const c of good[k]!) {
      const n = k === 0 ? paie(fort(s, 0, s.r.barge), c) : k === 1 ? paie(fort(s, 1, share), c) : sails ? paie(fort(s, 2, s.r.navire), c) : 0;
      s.bourse[c.s]! += n; if (n) { if (k === 2) s.voyages[c.s]!++; ev.push({ k: "debarque", s: c.s, t: k, n }); }
    }
  },
  suite(s, r) { s.vent = r.pick(rang(3).filter((x) => x !== s.vent)); },
  bilan: (s) => bilan(s, { reason: "maree", scores: s.bourse, exploit: (i) => s.voyages[i]! >= 2 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, bourse: i === null ? 0 : s.bourse[i]!, mises: mises(s), ...(s.variant === "brume" ? { barge: s.r.barge, tresor: tresor(s), navire: s.r.navire } : { barge: fort(s, 0, s.r.barge), tresor: fort(s, 1, tresor(s)), navire: fort(s, 2, s.r.navire) }), equipage: equipage(s), vent: s.variant === "brume" ? null : s.vent, bateaux: quai(s).map(sujet), journal: s.journal.map((j) => ({ ...j })), joueurs: s.bourse.map((bourse) => ({ bourse })) }),
});
