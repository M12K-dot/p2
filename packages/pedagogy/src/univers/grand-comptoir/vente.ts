/**
 * La Vente aux enchères. On mise sur une caisse fermée : son sujet est écrit dessus, sa difficulté non.
 *
 * Chaque vente a deux temps. D'abord l'enchère : un billet plié par joueur, sans voir ceux des autres. Le
 * cachet de cire dit entre quelles bornes se trouve la difficulté. Une caisse part par groupe de quatre
 * joueurs, aux plus fortes mises ; à égalité, chacun a la sienne. Puis l'épreuve : qui a la caisse répond à sa
 * question et touche sa valeur, qui ne l'a pas ouvre une petite caisse, facile. Trop miser ruine, trop peu aussi.
 */
import type { Difficulty } from "../../rng";
import { drawTopics, type Topic } from "../moteur";
import { bilan, cran, entier, jeu, oui, paie, sujet, z, type Socle, type Sujet } from "./commun";

const Rules = z.object({ ventes: z.int().min(2).max(8).default(5), shortVentes: z.int().min(2).max(5).default(3), depart: z.int().min(40).max(200).default(80), v1: z.int().min(5).max(80).default(30), v2: z.int().min(10).max(120).default(60), v3: z.int().min(20).max(200).default(100), petite: z.int().min(0).max(40).default(12), porteur: z.int().min(0).max(40).default(10) });
type R = z.infer<typeof Rules>;
type Lot = { topic: Topic; dur: Difficulty; de: Difficulty; a: Difficulty };
type S = Socle & { r: R; pool: Topic[]; phase: "enchere" | "epreuve"; vente: number; ventes: number; lot: Lot; petites: [Topic, Topic]; bourse: number[]; mises: number[]; a: boolean[]; grosses: number[] };
export type VenteChoice = { mise: number } | { ouvre: true; porteur: boolean } | { petite: number };
export type VenteView = { round: number; rounds: number; phase: "enchere" | "epreuve"; vente: number; ventes: number; lots: number; lot: Sujet & { de: number; a: number; dur: number | null }; valeurs: [number, number, number]; petite: number; petites: Sujet[]; porteur: number; bourse: number; gagne: boolean; joueurs: { bourse: number; mise: number | null; gagne: boolean }[] };
const valeurs = (s: S): [number, number, number] => [s.r.v1, s.r.v2, s.r.v3];
/** La borne basse et la borne haute du cachet, qui contiennent toujours la vraie difficulté. */
function lot(s: Pick<S, "pool" | "variant">, r: { int(a: number, b: number): number; pick<T>(x: readonly T[]): T }, k: number): Lot {
  const dur = r.int(1, 3) as Difficulty, bornes = ([[1, 2], [2, 3], [1, 3]] as [Difficulty, Difficulty][]).filter(([a, b]) => a <= dur && dur <= b), [de, a] = s.variant === "sans-cachet" ? [1, 3] as const : r.pick(bornes);
  return { topic: s.pool[k % s.pool.length]!, dur, de: de as Difficulty, a: a as Difficulty };
}
const combien = (n: number) => Math.max(1, Math.round(n / 4));

export const vente = jeu<S, VenteChoice, VenteView, R>({
  rules: Rules, variants: ["classique", "sans-cachet"], seats: { min: 2, max: 40, fill: 5 },
  setup(o, r, b) { const ventes = o.short ? o.rules.shortVentes : o.rules.ventes, pool = drawTopics(o.topics, ventes * 3, r), s = { ...b, rounds: ventes * 2, r: o.rules, pool, phase: "enchere" as const, vente: 1, ventes, petites: [pool[ventes]!, pool[ventes + 1]!] as [Topic, Topic], bourse: o.seats.map(() => o.rules.depart), mises: o.seats.map(() => 0), a: o.seats.map(() => false), grosses: o.seats.map(() => 0) }; return { ...s, lot: lot(s, r, 0) }; },
  check(s, i, raw) { if (s.phase === "enchere") return { mise: entier(raw, "mise", 0, s.bourse[i]!) }; if (!s.a[i]) return { petite: entier(raw, "petite", 0, 1) }; const porteur = oui(raw, "porteur"); return { ouvre: true, porteur: porteur && s.bourse[i]! >= s.r.porteur }; },
  demand: (s, _i, c) => ("mise" in c ? null : "petite" in c ? { topic: s.petites[c.petite]!.id, difficulty: 1 } : { topic: s.lot.topic.id, difficulty: cran(s.lot.dur, c.porteur ? -1 : 0) }),
  bot(s, i, r) {
    if (s.phase === "epreuve") return s.a[i] ? { ouvre: true, porteur: s.lot.dur === 3 && s.bourse[i]! >= s.r.porteur && r.next() < 0.5 } : { petite: r.int(0, 1) };
    const v = valeurs(s), mid = (v[s.lot.de - 1]! + v[s.lot.a - 1]!) / 2; return { mise: Math.min(s.bourse[i]!, Math.round(mid * (0.25 + 0.4 * r.next()))) };
  },
  joue(s, coups, _r, ev) {
    if (s.phase === "enchere") {
      s.mises = s.mises.map(() => 0); for (const c of coups) if ("mise" in c.c) s.mises[c.s] = c.c.mise;
      const k = combien(s.mises.length), order = [...s.mises].sort((a, b) => b - a), bar = order[Math.min(k, order.length) - 1]!;
      s.a = s.mises.map((m) => m > 0 && m >= bar);
      s.mises.forEach((m, i) => { if (s.a[i]) { s.bourse[i]! -= m; ev.push({ k: "adjuge", s: i, n: m }); } });
      if (!s.a.some(Boolean)) ev.push({ k: "invendue" });
      ev.push({ k: "cachet-rompu", n: s.lot.dur }); return;
    }
    for (const c of coups) {
      if ("petite" in c.c) { const n = paie(s.r.petite, c); if (c.ok) s.bourse[c.s]! += n; ev.push({ k: c.ok ? "petite" : "petite-ratee", s: c.s, t: c.c.petite, n: c.ok ? n : 0 }); continue; }
      if (!("ouvre" in c.c)) continue;
      if (c.c.porteur) s.bourse[c.s]! -= s.r.porteur;
      if (c.ok) { const n = paie(valeurs(s)[s.lot.dur - 1]!, c); s.bourse[c.s]! += n; if (s.lot.dur === 3) s.grosses[c.s]!++; ev.push({ k: "caisse", s: c.s, n }); } else ev.push({ k: "caisse-ratee", s: c.s, n: s.mises[c.s]! });
    }
  },
  suite(s, r) { if (s.phase === "enchere") { s.phase = "epreuve"; return; } s.phase = "enchere"; s.vente++; s.lot = lot(s, r, s.vente - 1); s.petites = [s.pool[s.ventes + 2 * (s.vente - 1)]!, s.pool[s.ventes + 2 * (s.vente - 1) + 1]!]; s.a = s.a.map(() => false); s.mises = s.mises.map(() => 0); },
  bilan: (s) => bilan(s, { reason: "marteau", scores: s.bourse, exploit: (i) => s.grosses[i]! > 0 }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, phase: s.phase, vente: s.vente, ventes: s.ventes, lots: combien(s.mises.length), lot: { ...sujet(s.lot.topic), de: s.lot.de, a: s.lot.a, dur: s.phase === "epreuve" ? s.lot.dur : null }, valeurs: valeurs(s), petite: s.r.petite, petites: s.petites.map(sujet), porteur: s.r.porteur, bourse: i === null ? 0 : s.bourse[i]!, gagne: i !== null && s.a[i]!, joueurs: s.bourse.map((bourse, k) => ({ bourse, mise: s.phase === "epreuve" ? s.mises[k]! : null, gagne: s.a[k]! })) }),
});
