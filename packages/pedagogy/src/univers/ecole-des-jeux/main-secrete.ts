/**
 * La Main Secrète. Des cartes de matières, deux en main et trois communes qui se découvrent peu à peu.
 *
 * À chaque tour, on choisit la carte de sa main que l'on veut sceller, puis on suit, on relance ou on
 * abandonne. L'épreuve porte sur la matière de la carte : réussie, la carte est scellée et multiplie la main.
 * Sans aucun sceau, une main ne peut rien emporter : le pot se gagne en répondant juste.
 * Les mains sont distribuées par force égale : chacun reçoit tour à tour les bonnes et les moins bonnes.
 */
import { Rng } from "../../rng";
import { RuleError, clamp, drawTopics, hit, type Topic } from "../moteur";
import { trait } from "./adversaires";
import { bilan, mode, nombre, parmi, range, sujet, z, type Base, type Sujet } from "./commun";
import { ouvrir, releve, verser, type Caisse } from "./jetons";
import { type CarteMain, type Figure, figure, force } from "./regles";

const Rules = z.object({
  niveau: z.int().min(0).max(3).default(0), rounds: z.int().min(2).max(8).default(4), shortRounds: z.int().min(2).max(5).default(3), depart: z.int().min(40).max(400).default(80),
  entree: z.int().min(1).max(20).default(4), suivre: z.int().min(1).max(30).default(6), relancer: z.int().min(2).max(60).default(12), sceau: z.number().min(0).max(1).default(0.35),
});
type R = z.infer<typeof Rules>;
type Main = { cartes: CarteMain[]; scelle: number[]; pose: number; couche: boolean };
export const MAIN_GESTES = ["suivre", "relancer", "coucher"] as const;
type MG = (typeof MAIN_GESTES)[number];
export type Abattage = { round: number; communes: CarteMain[]; mains: { cartes: CarteMain[] | null; scelle: number[]; figure: Figure | null; total: number; gain: number }[] };
type S = Base & { r: R; tour: 1 | 2; familles: Topic[]; caisse: Caisse; mains: Main[]; communes: CarteMain[]; ordre: number[]; abat: Abattage | null };
export type MainChoice = { geste: "coucher" } | { geste: "suivre" | "relancer"; carte: number };
export type MainView = {
  tour: 1 | 2; round: number; rounds: number; familles: Sujet[]; communes: (CarteMain | null)[]; pot: number; bourses: number[]; couts: { suivre: number; relancer: number }; sceau: number;
  moi: { cartes: CarteMain[]; scelle: number[]; figure: Figure; total: number } | null; joueurs: { pose: number; couche: boolean; sceaux: number }[]; abat: Abattage | null; releve: { r: number; n: number; x: string }[];
};
const total = (s: S, m: Main, common: readonly CarteMain[]) => Math.round(force(m.cartes, common) * (1 + s.r.sceau * m.scelle.reduce((a, b) => a + b, 0)));

/** Distribue `n` mains, puis les range par force : le siège qui reçoit la plus forte tourne à chaque manche. */
function donne(n: number, round: number, ordre: readonly number[], r: Rng): { mains: Main[]; communes: CarteMain[] } {
  const deck = r.shuffle(range(4).flatMap((f) => range(9).map((v) => ({ f, v: v + 1 })))), communes = deck.slice(0, 3);
  const hands = range(n).map((i) => deck.slice(3 + i * 2, 5 + i * 2)).sort((a, b) => force(b, communes) - force(a, communes)), step = Math.max(1, Math.floor(n / 2) + (n % 2 === 0 ? 1 : 0));
  const mains: Main[] = [];
  hands.forEach((cartes, k) => { mains[ordre[(k + (round - 1) * step) % n]!] = { cartes, scelle: [0, 0], pose: 0, couche: false }; });
  return { mains, communes };
}
const antes = (s: S) => s.mains.forEach((m, i) => { m.pose += verser(s.caisse, s.round, i, null, s.r.entree, "entree"); });

export const mainSecrete = mode<S, MainChoice, MainView, R>({
  rules: Rules, variants: ["classique", "deux-visibles"], seats: { min: 2, max: 8, fill: 4 }, tunable: ["rounds", "shortRounds", "relancer", "niveau"],
  setup(o, r, base) {
    const n = o.seats.length, ordre = r.shuffle(range(n)), s: S = { ...base, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, tour: 1, familles: drawTopics(o.topics, 4, r), caisse: ouvrir(o.seats.map(() => o.rules.depart)), ordre, abat: null, ...donne(n, 1, ordre, r) };
    antes(s); return s;
  },
  active: (s, i) => !s.mains[i]!.couche,
  check(s, i, raw) {
    const geste = parmi(raw, "geste", MAIN_GESTES);
    if (geste === "coucher") return { geste };
    const carte = nombre(raw, "carte", 0, 1);
    if (s.mains[i]!.scelle[carte]) throw new RuleError("deja-scellee");
    return { geste, carte };
  },
  demand: (s, i, c) => (c.geste === "coucher" ? null : { topic: s.familles[s.mains[i]!.cartes[c.carte]!.f]!.id, difficulty: s.mains[i]!.cartes[c.carte]!.v >= 7 ? (Math.min(3, s.base + 1) as 1 | 2 | 3) : s.base }),
  cerveau(v, t) {
    const k = trait(t.esprit, t.r), me = v.moi!, free = [0, 1].filter((i) => !me.scelle[i]), carte = free.sort((a, b) => me.cartes[a]!.v - me.cartes[b]!.v)[0] ?? 0;
    const fort = clamp((me.total - 14) / 34, 0, 1), peur = v.joueurs.some((j, i) => i !== t.me && !j.couche && j.pose > v.joueurs[t.me]!.pose) ? 0.12 : 0;
    if (fort + k.audace * 0.35 + k.bluff * 0.2 < 0.28 + peur + (1 - t.esprit.a) * 0.15) return { geste: "coucher" };
    return { geste: fort + k.audace * 0.4 + (t.r.next() < k.bluff * 0.3 ? 0.4 : 0) > 0.85 ? "relancer" : "suivre", carte };
  },
  resolve(s, moves, r, ev) {
    for (const m of moves) {
      const h = s.mains[m.seat]!, c = m.choice;
      // sans réponse à temps, la main est posée : rien de plus n'est perdu
      if (!c || c.geste === "coucher") { h.couche = true; ev.push({ k: "couche", s: m.seat }); continue; }
      // une relance ne part que sur une bonne réponse ; sinon la main suit seulement
      const up = c.geste === "relancer" && hit(m); h.pose += verser(s.caisse, s.round, m.seat, null, up ? s.r.relancer : s.r.suivre, up ? "relancer" : "suivre");
      ev.push({ k: up ? "relance" : "suit", s: m.seat, n: h.pose });
      if (hit(m)) { h.scelle[c.carte] = Math.round(m.strength * 100) / 100; ev.push({ k: "scelle", s: m.seat }); } else ev.push({ k: "sceau-rate", s: m.seat });
    }
    const live = range(s.mains.length).filter((i) => !s.mains[i]!.couche);
    if (s.tour === 1 && live.length > 1) { s.tour = 2; ev.push({ k: "decouvre" }); return null; }
    // l'abattage : le gagnant prend à chacun au plus ce qu'il a lui-même posé ; le reste est rendu.
    // Une main sans aucun sceau, donc sans bonne réponse, ne peut rien emporter.
    const score = s.mains.map((m) => (m.couche ? -1 : total(s, m, s.communes))), sealed = live.filter((i) => s.mains[i]!.scelle.some(Boolean)), top = Math.max(-1, ...sealed.map((i) => score[i]!)), win = sealed.filter((i) => score[i] === top), cap = win.length ? Math.max(...win.map((i) => s.mains[i]!.pose)) : 0, gain = s.mains.map(() => 0);
    let pot = 0;
    s.mains.forEach((m, i) => { if (win.includes(i)) { gain[i]! += verser(s.caisse, s.round, null, i, m.pose, "retour") - m.pose; return; } const taken = win.length ? Math.min(cap, m.pose) : 0; pot += taken; gain[i] = -taken; if (m.pose > taken) verser(s.caisse, s.round, null, i, m.pose - taken, "retour"); });
    for (const i of win) gain[i]! += verser(s.caisse, s.round, null, i, Math.floor(pot / win.length) + 3 * s.mains[i]!.scelle.filter(Boolean).length, "abattage");
    s.abat = { round: s.round, communes: s.communes, mains: s.mains.map((m, i) => ({ cartes: live.length > 1 && !m.couche ? m.cartes : null, scelle: m.scelle, figure: live.length > 1 && !m.couche ? figure([...m.cartes, ...s.communes]) : null, total: Math.max(0, live.length > 1 ? score[i]! : 0), gain: gain[i]! })) };
    ev.push({ k: "abattage" }); for (const i of win) ev.push({ k: "emporte", s: i, n: gain[i], x: live.length > 1 ? figure([...s.mains[i]!.cartes, ...s.communes]) : "" });
    if (s.round >= s.rounds) return bilan(s, { reason: "derniere-main", scores: s.caisse.soldes });
    s.round++; s.tour = 1; Object.assign(s, donne(s.mains.length, s.round, s.ordre, r));
    // une bourse vide est regarnie : tout le monde joue la main suivante
    s.caisse.soldes.forEach((b, i) => { const need = s.r.entree + s.r.suivre * 2; if (b < need) { verser(s.caisse, s.round, null, i, need - b, "secours"); ev.push({ k: "secours", s: i }); } });
    antes(s); return null;
  },
  view(s, i) {
    const shown = s.tour === 2 ? 3 : s.variant === "deux-visibles" ? 2 : 1, common = s.communes.slice(0, shown), h = i === null ? null : s.mains[i]!;
    return {
      tour: s.tour, round: s.round, rounds: s.rounds, familles: s.familles.map(sujet), communes: s.communes.map((c, k) => (k < shown ? c : null)), pot: s.mains.reduce((n, m) => n + m.pose, 0), bourses: [...s.caisse.soldes], couts: { suivre: s.r.suivre, relancer: s.r.relancer }, sceau: s.r.sceau,
      moi: h ? { cartes: h.cartes, scelle: h.scelle, figure: figure([...h.cartes, ...common]), total: total(s, h, common) } : null, joueurs: s.mains.map((m) => ({ pose: m.pose, couche: m.couche, sceaux: m.scelle.filter(Boolean).length })), abat: s.abat, releve: i === null ? [] : releve(s.caisse, i),
    };
  },
});
