/**
 * La Guilde (ensemble). Première manche : l'assemblée choisit une spécialité et un motif, sans question.
 * La spécialité fixe une charte : les métiers qu'il faut réunir. Ensuite, quatre voyageurs attendent à
 * l'auberge ; chacun a son métier, sa matière et son départ annoncé. Convaincre un voyageur demande
 * plusieurs bonnes réponses. La guilde est fondée quand la charte est pleine.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { METIERS, MOTIFS, SPECS, carnet, cent, charge, finCommune, mains, mieux, nombre, noter, sujets, val, type Apport, type Carnet, type Sujet } from "./commun";

export const GuildeRules = z.object({
  rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(9).default(6),
  need: z.number().min(0.2).max(2).default(0.64), stay: z.int().min(2).max(5).default(3), friend: z.number().min(0).max(0.9).default(0.5), spare: z.int().min(0).max(3).default(2),
});
type R = z.infer<typeof GuildeRules>;
/** Les métiers qu'exige chaque spécialité : bâtisseur, éclaireur, soigneur, savant, passeur, gardien. */
export const CHARTES: readonly (readonly number[])[] = [[2, 1, 0, 1, 1, 0], [0, 2, 1, 0, 2, 0], [1, 0, 1, 2, 0, 1], [0, 1, 2, 1, 0, 1], [1, 1, 0, 0, 1, 2]];
export type Voyageur = { metier: number; sujet: number; besoin: number; fait: number; part: number; /** Métier de son ami : recruté, l'un aide à convaincre l'autre. */ ami: number | null };
export type GuildeState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; mains: number; c: Carnet; offre: number[]; motifs: number[]; spec: number | null; motif: number; charte: number[]; salle: number[]; table: Voyageur[]; sujets: Topic[]; venus: number; court: boolean };
export type GuildeChoice = { spec: number; motif: number } | { v: number };
export type GuildeView = { round: number; rounds: number; sujets: Sujet[]; offre: number[]; motifs: number[]; spec: number | null; motif: number; charte: number[]; salle: number[]; table: Voyageur[]; mine: number | null };
/** Ce qui manque encore à la charte, par métier. */
export const manque = (s: { charte: number[]; salle: number[] }) => s.charte.map((n, k) => Math.max(0, n - s.salle[k]!));
/** La charte d'une partie courte : quelques places de moins, prises là où il en faut le plus. */
const courte = (w: readonly number[], less: number) => { const q = [...w]; for (let k = 0; k < less; k++) { const top = q.lastIndexOf(Math.max(...q)); q[top]!--; } return q; };
function venir(s: GuildeState, r: Rng) {
  while (s.table.length < 4) {
    const m = manque(s), want = m.flatMap((n, k) => (n > s.table.filter((v) => v.metier === k).length ? [k] : [])), here = s.table.some((v) => m[v.metier]! > 0);
    const metier = want.length && (!here || r.next() < 0.55) ? r.pick(want) : r.int(0, METIERS - 1), i = s.venus++;
    const mate = s.variant === "amis" ? s.table.find((v) => v.ami === null && v.metier !== metier) : undefined; if (mate) mate.ami = metier;
    s.table.push({ metier, sujet: i % s.sujets.length, besoin: charge(s.mains, s.r.need, 0.5), fait: 0, part: s.round + s.r.stay + (s.round === 1 ? s.table.length % 2 : 0), ami: mate ? mate.metier : null });
  }
}
export const guilde: Engine<GuildeState, GuildeChoice, GuildeView, R> = {
  rules: GuildeRules, variants: ["auberge", "amis"], seats: { min: 1, max: 40, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    const s: GuildeState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds, mains: mains(o), c: carnet(o.seats.length), offre: r.shuffle(Array.from({ length: SPECS }, (_, i) => i)).slice(0, 3).sort(), motifs: r.shuffle(Array.from({ length: MOTIFS }, (_, i) => i)).slice(0, 4), spec: null, motif: 0, charte: Array.from({ length: METIERS }, () => 0), salle: Array.from({ length: METIERS }, () => 0), table: [], sujets: drawTopics(o.topics, 12, r), venus: 0, court: o.short };
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => 0, shares: () => true,
  check(s, _i, raw) {
    if (s.spec === null) { const spec = nombre(raw, "spec", SPECS), motif = nombre(raw, "motif", MOTIFS); if (!s.offre.includes(spec) || !s.motifs.includes(motif)) throw new RuleError("invalide"); return { spec, motif }; }
    return { v: nombre(raw, "v", s.table.length) };
  },
  demand: (s, _i, c) => ("v" in c ? { topic: s.sujets[s.table[c.v]!.sujet]!.id, difficulty: s.base } : null),
  bot(s, _i, r) {
    if (s.spec === null) return { spec: r.pick(s.offre), motif: r.pick(s.motifs) };
    const m = manque(s); return { v: mieux(s.table.map((_, k) => k), (k) => { const v = s.table[k]!; return (m[v.metier]! > 0 ? 3 : 0) + v.fait / v.besoin + (v.part <= s.round + 1 ? 0.3 : 0) + r.next() * 0.2; }, r) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [];
    if (s.spec === null) {
      const count = (k: "spec" | "motif", of: number[]) => mieux(of, (x) => moves.filter((m) => m.choice && "spec" in m.choice && m.choice[k] === x).length, r);
      s.spec = count("spec", s.offre); s.motif = count("motif", s.motifs); s.charte = courte(CHARTES[s.spec]!, s.court ? s.r.spare : 0); ev.push({ k: "charte", n: s.spec, t: s.motif }); s.round++; venir(s, r); return { state: s, events: ev, outcome: null };
    }
    noter(s.c, moves, () => true, ev);
    const gone = new Set<number>();
    s.table.forEach((v, k) => {
      const ok = moves.filter((m) => m.choice && "v" in m.choice && m.choice.v === k && hit(m)); if (!ok.length) return;
      v.fait = cent(v.fait + sum(ok.map(val))); for (const m of ok) ev.push({ k: "convainc", s: m.seat, t: k });
      if (v.fait >= v.besoin) { const useful = manque(s)[v.metier]! > 0; s.salle[v.metier]!++; gone.add(k); ev.push({ k: useful ? "recrue" : "recrue-hors", t: k, n: v.metier }); }
    });
    for (const k of gone) { const a = s.table[k]!.ami; if (a !== null) s.table.forEach((v, j) => { if (!gone.has(j) && v.metier === a && v.ami === s.table[k]!.metier) { v.besoin = Math.max(0.5, cent(v.besoin * s.r.friend)); ev.push({ k: "ami", t: j }); } }); }
    if (!sum(manque(s))) return { state: s, events: [...ev, { k: "fondee" }], outcome: finCommune(s.c, true, "charte-pleine", () => s.round < s.rounds) };
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finCommune(s.c, false, "charte-vide", () => false) };
    s.table.forEach((v, k) => { if (!gone.has(k) && v.part <= s.round) { gone.add(k); ev.push({ k: "depart", t: k, n: v.metier }); } });
    s.table = s.table.filter((_, k) => !gone.has(k)); s.round++; venir(s, r); return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, sujets: sujets(s.table.map((v) => s.sujets[v.sujet]!)), offre: [...s.offre], motifs: [...s.motifs], spec: s.spec, motif: s.motif, charte: [...s.charte], salle: [...s.salle], table: s.table.map((v) => ({ ...v })), mine: seat }),
};
export const apportGuilde = (s: GuildeState, i: number): Apport[] => [{ k: "renfort", i: 0, n: s.c.justes[i]! }];
