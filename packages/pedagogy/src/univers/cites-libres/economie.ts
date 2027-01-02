/**
 * L'Économie du monde (chacun pour sa maison). Quatre biens. On produit, on échange à la halle, dont
 * les réserves sont comptées, et on livre des commandes qui demandent plusieurs biens à la fois.
 * Chacun produit mieux un bien : personne ne peut tout faire seul. Le reste du stock est gardé après la partie.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clone, drawTopics, hit, sum, type Engine, type Ev, type Topic } from "../moteur";
import { BIENS, carnet, dur, finRang, mieux, mot, nombre, noter, regard, sujets, type Apport, type Carnet, type Depart, type Sujet } from "./commun";

export const EconomieRules = z.object({
  rounds: z.int().min(6).max(14).default(9), shortRounds: z.int().min(5).max(9).default(6), make: z.int().min(1).max(5).default(2), gift: z.int().min(0).max(3).default(1), store: z.int().min(6).max(30).default(12),
  hall: z.int().min(2).max(20).default(6), swap: z.int().min(1).max(5).default(2), price: z.int().min(1).max(10).default(3), bonus: z.int().min(0).max(20).default(4),
});
type R = z.infer<typeof EconomieRules>;
export type Commande = { besoin: number[]; prix: number; sujet: number };
export type EconomieState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; c: Carnet; atout: number[]; stock: number[][]; halle: number[]; commandes: Commande[]; ecus: number[]; sujets: Topic[]; livrees: number };
export type EconomieChoice = { act: "produire"; bien: number } | { act: "livrer"; c: number } | { act: "echanger"; donne: number; prend: number };
export type EconomieView = { round: number; rounds: number; make: number; gift: number; swap: number; store: number; /** Une matière par bien, puis une par commande, puis celle de la halle. */ sujets: Sujet[]; atout: number[]; stock: number[][]; halle: number[]; commandes: Commande[]; scores: number[]; mine: number | null };
const peut = (s: EconomieState, i: number, c: Commande) => c.besoin.every((n, b) => s.stock[i]![b]! >= n);
function commande(s: EconomieState, r: Rng): Commande {
  const big = s.variant === "grandes" ? 5 : r.int(3, 4), besoin = [0, 0, 0, 0], kinds = r.shuffle([0, 1, 2, 3]).slice(0, s.variant === "grandes" ? 3 : 2); for (let k = 0; k < big; k++) besoin[kinds[k % kinds.length]!]!++;
  return { besoin, prix: big * s.r.price + s.r.bonus * (kinds.length - 1) + r.int(0, 3), sujet: s.livrees++ };
}
const sujet = (s: EconomieState, k: number) => s.sujets[(k + s.round * 3) % s.sujets.length]!;
export const economie: Engine<EconomieState, EconomieChoice, EconomieView, R> = {
  rules: EconomieRules, variants: ["marche", "grandes"], seats: { min: 1, max: 30, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), g = regard(o as Depart<unknown>), at = r.int(0, 3);
    const s: EconomieState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, c: carnet(o.seats.length), atout: o.seats.map((_, i) => { const c = g.sieges[i]?.cite; return c === undefined ? (at + i) % BIENS : g.cites[c]!.spec % BIENS; }), stock: o.seats.map(() => [1, 1, 1, 1]), halle: [0, 1, 2, 3].map(() => o.rules.hall), commandes: [], ecus: o.seats.map(() => 0), sujets: drawTopics(o.topics, 11, r), livrees: 0 };
    for (let k = 0; k < 3; k++) s.commandes.push(commande(s, r)); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => null,
  check(s, i, raw) {
    const act = mot(raw, "act", ["produire", "livrer", "echanger"] as const), st = s.stock[i]!;
    if (act === "produire") { const bien = nombre(raw, "bien", BIENS); if (st[bien]! >= s.r.store) throw new RuleError("entrepot-plein"); return { act, bien }; }
    if (act === "livrer") { const c = nombre(raw, "c", s.commandes.length); if (!peut(s, i, s.commandes[c]!)) throw new RuleError("stock-insuffisant"); return { act, c }; }
    const donne = nombre(raw, "donne", BIENS), prend = nombre(raw, "prend", BIENS); if (donne === prend) throw new RuleError("meme-bien"); if (st[donne]! < s.r.swap) throw new RuleError("stock-insuffisant"); if (s.halle[prend]! < s.r.swap) throw new RuleError("halle-vide"); return { act, donne, prend };
  },
  demand: (s, _i, c) => ({ topic: sujet(s, c.act === "produire" ? c.bien : c.act === "livrer" ? 4 + c.c : 7).id, difficulty: dur(s.base, c.act === "livrer" ? 1 : 0) }),
  bot(s, i, r) {
    const ready = s.commandes.flatMap((c, k) => (peut(s, i, c) ? [k] : [])); if (ready.length) return { act: "livrer", c: mieux(ready, (k) => s.commandes[k]!.prix, r) };
    const st = s.stock[i]!, lack = (c: Commande) => c.besoin.map((n, b) => Math.max(0, n - st[b]!)), goal = mieux(s.commandes, (c) => c.prix / 3 - sum(lack(c).map((n, b) => (b === s.atout[i] ? n * 0.7 : n))) + r.next() * 0.5, r), miss = lack(goal), want = mieux([0, 1, 2, 3], (b) => miss[b]! * (b === s.atout[i] ? 1.3 : 1), r);
    const spare = [0, 1, 2, 3].filter((b) => b !== want && st[b]! - goal.besoin[b]! >= s.r.swap); if (want !== s.atout[i] && spare.length && s.halle[want]! >= s.r.swap && r.next() < 0.7) return { act: "echanger", donne: mieux(spare, (b) => st[b]!, r), prend: want };
    return { act: "produire", bien: st[want]! < s.r.store ? want : st.findIndex((n) => n < s.r.store) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], done = new Set<number>(); noter(s.c, moves, () => true, ev);
    for (const m of r.shuffle(moves.filter((x) => x.choice && hit(x)))) {
      const c = m.choice!, st = s.stock[m.seat]!;
      if (c.act === "produire") { const n = Math.min(s.r.store - st[c.bien]!, s.r.make + (c.bien === s.atout[m.seat] ? s.r.gift : 0)); st[c.bien]! += n; ev.push({ k: "produit", s: m.seat, t: c.bien, n }); }
      else if (c.act === "echanger") { if (s.halle[c.prend]! < s.r.swap) { ev.push({ k: "halle-vide", s: m.seat, t: c.prend }); continue; } st[c.donne]! -= s.r.swap; st[c.prend]! += s.r.swap; s.halle[c.donne]! += s.r.swap; s.halle[c.prend]! -= s.r.swap; ev.push({ k: "troc", s: m.seat, o: c.donne, t: c.prend, n: s.r.swap }); }
      else { const q = s.commandes[c.c]!; q.besoin.forEach((n, b) => { st[b]! -= n; }); s.ecus[m.seat]! += q.prix; done.add(c.c); ev.push({ k: "livre", s: m.seat, t: c.c, n: q.prix }); }
    }
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finRang(s.c, s.ecus, (i) => i, Math.max(1, Math.floor(s.ecus.length / 2)), "bonnes-affaires", "aucune-livraison") };
    for (const k of done) s.commandes[k] = commande(s, r); s.round++; return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, make: s.r.make, gift: s.r.gift, swap: s.r.swap, store: s.r.store, sujets: sujets([0, 1, 2, 3, 4, 5, 6, 7].map((k) => sujet(s, k))), atout: [...s.atout], stock: s.stock.map((x) => [...x]), halle: [...s.halle], commandes: s.commandes.map((c) => ({ ...c, besoin: [...c.besoin] })), scores: [...s.ecus], mine: seat }),
};
export const apportEconomie = (s: EconomieState, i: number): Apport[] => s.stock[i]!.flatMap((n, b): Apport[] => (n > 1 ? [{ k: "biens", i: b, n: Math.min(4, n - 1) }] : []));
