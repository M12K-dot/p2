/**
 * La Remontée. Le match a mal commencé : les favoris n'ont plus que quelques points à prendre, et nous beaucoup.
 *
 * Toute la salle est dans la même équipe. À chaque échange, les favoris annoncent leur attaque : combien de bras il
 * faut pour l'arrêter. On défend, ou on attaque. Assez de défenses réussies : leur point n'existe pas, et la
 * défense nourrit notre élan. Nos attaques réussies font des points, et l'élan en ajoute. Quand les favoris
 * ratent leur attaque, rien ne tombe. Une fois par match, un temps mort fige leur attaque pour un échange.
 * Un élève seul part avec un point d'avance de plus sur la balle de match, car ses guerriers l'attendent ; à trois
 * élèves ou plus, un point de retard de plus.
 */
import { RuleError, type Topic } from "../moteur";
import type { Rng } from "../../rng";
import { bilanSalle, cran, jeu, parmi, part, sujet, tire, z, type Score, type Socle, type Sujet } from "./commun";

const Rules = z.object({ rounds: z.int().min(6).max(20).default(12), shortRounds: z.int().min(5).max(14).default(8), cible: z.int().min(15).max(40).default(25), retard: z.int().min(4).max(20).default(10), shortRetard: z.int().min(3).max(14).default(7), marge: z.int().min(2).max(10).default(5), shortMarge: z.int().min(2).max(8).default(4), favoris: z.number().min(0.3).max(1).default(0.8), elanMax: z.int().min(0).max(4).default(2) });
type R = z.infer<typeof Rules>;
type S = Socle & { r: R; pool: Topic[]; sujets: Topic[]; nous: number; eux: number; faut: number; parPoint: number; elan: number; mort: number | null; courbe: Score[]; gestes: number[]; poids: number };
const GESTES = ["attaque", "defense", "temps-mort"] as const;
export type RemonteeChoice = { geste: (typeof GESTES)[number] };
export type RemonteeView = { round: number; rounds: number; nous: number; eux: number; cible: number; faut: number; parPoint: number; elan: number; elanMax: number; mort: boolean; attaque: Sujet; defense: Sujet; courbe: Score[]; forts: boolean };
const annonce = (s: Pick<S, "poids" | "variant" | "round">, r: Rng) => Math.max(1, Math.round(s.poids * (r.next() < (s.variant === "favoris-en-feu" ? 0.5 : 0.3) ? 0.42 : 0.26)));

export const remontee = jeu<S, RemonteeChoice, RemonteeView, R>({
  rules: Rules, variants: ["classique", "favoris-en-feu"], seats: { min: 1, max: 40, fill: 6 }, teams: 0, shares: () => true,
  setup(o, r, b) {
    const poids = o.seats.length, eleves = o.seats.filter((x) => !x.bot).length, pool = tire(o.topics, Math.max(4, o.topics.length), r), nous = o.rules.cible - (o.short ? o.rules.shortRetard : o.rules.retard) - (eleves >= 3 ? 1 : 0), eux = o.rules.cible - (o.short ? o.rules.shortMarge : o.rules.marge) - (eleves <= 1 ? 1 : 0), s = { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, pool, sujets: pool.slice(0, 2), nous, eux, poids, parPoint: Math.max(1, Math.round(poids * 0.3)), elan: 0, mort: null, courbe: [[nous, eux] as Score], gestes: o.seats.map(() => 0) };
    return { ...s, faut: annonce(s, r) };
  },
  check(s, _i, raw) { const geste = parmi(raw, "geste", GESTES); if (geste === "temps-mort" && s.mort !== null) throw new RuleError("temps-mort-pris"); return { geste }; },
  demand: (s, _i, c) => (c.geste === "temps-mort" ? null : { topic: s.sujets[c.geste === "attaque" ? 0 : 1]!.id, difficulty: cran(s.base) }),
  bot(s, i, r) { const q = s.faut / (s.poids * 0.68), rang = (i * 7 + s.round * 3) % s.poids; if (s.eux >= s.r.cible - 1 && s.mort === null && rang === 0 && !s.eleves.some(Boolean)) return { geste: "temps-mort" }; return { geste: rang / s.poids < q && r.next() < 0.85 ? "defense" : "attaque" }; },
  joue(s, coups, r, ev) {
    const arret = coups.find((c) => c.c.geste === "temps-mort"), def = coups.filter((c) => c.ok && c.c.geste === "defense"), att = coups.filter((c) => c.ok && c.c.geste === "attaque");
    for (const c of coups) if (c.c.geste !== "temps-mort") { if (!c.ok) ev.push({ k: "rate", s: c.s }); else { s.apport[c.s]! += part(1, c); s.gestes[c.s]!++; } }
    if (arret) { s.mort = s.round; ev.push({ k: "temps-mort", s: arret.s }); }
    for (const c of att) ev.push({ k: "attaque", s: c.s }); for (const c of def) ev.push({ k: "defense", s: c.s });
    const tenu = def.length >= s.faut, base = Math.floor(att.length / s.parPoint), n = base ? base + s.elan : 0;
    if (n) { s.nous = Math.min(s.r.cible, s.nous + n); for (const c of att) s.apport[c.s]! += 5; ev.push({ k: "notre-point", n }); }
    if (!arret && s.nous < s.r.cible) { if (tenu) { for (const c of def) s.apport[c.s]! += 5; ev.push({ k: "tenu", n: def.length }); } else if (r.next() < s.r.favoris) { s.eux++; ev.push({ k: "leur-point", n: 1 }); } else ev.push({ k: "dehors" }); }
    s.elan = tenu ? Math.min(s.r.elanMax, s.elan + 1) : n ? s.elan : 0; s.courbe.push([s.nous, s.eux]);
  },
  finie: (s) => s.nous >= s.r.cible || s.eux >= s.r.cible,
  suite(s, r) { s.faut = annonce(s, r); s.sujets = tire(s.pool, 2, r); },
  bilan(s) { const won = s.nous >= s.r.cible; return bilanSalle(s, won, { reason: won ? "renverse" : s.eux >= s.r.cible ? "favoris" : "fin-du-temps", exploit: () => s.r.cible - s.eux >= 2 }); },
  view: (s) => ({ round: s.round, rounds: s.rounds, nous: s.nous, eux: s.eux, cible: s.r.cible, faut: s.faut, parPoint: s.parPoint, elan: s.elan, elanMax: s.r.elanMax, mort: s.mort !== null, attaque: sujet(s.sujets[0]!), defense: sujet(s.sujets[1]!), courbe: s.courbe.map((c) => [...c] as Score), forts: s.faut > Math.round(s.poids * 0.3) }),
});
