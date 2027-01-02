/**
 * Le Marché mondial (chacun sa nef). Cinq ports, quatre biens. Un bien rare coûte cher, un bien abondant
 * coûte peu. On achète ici, on vend au port voisin où l'on arrive. Chaque voyage déplace les stocks, donc
 * les prix : la bonne route d'aujourd'hui ne sera pas celle de demain.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, clamp, clone, drawTopics, hit, type Engine, type Ev, type Topic } from "../moteur";
import { BIENS, carnet, dur, finRang, mieux, nombre, noter, regard, sujets, type Apport, type Carnet, type Depart, type Enseigne, type Sujet } from "./commun";

export const MarcheRules = z.object({
  rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(9).default(6), base: z.int().min(4).max(20).default(10), slope: z.number().min(0.2).max(3).default(0.9), hold: z.int().min(1).max(6).default(3), back: z.int().min(0).max(4).default(1), crowd: z.int().min(0).max(5).default(1),
});
type R = z.infer<typeof MarcheRules>;
export const PORTS = 5;
/** Les routes du ciel : de chaque port, trois voisins. */
export const ROUTES: readonly (readonly number[])[] = [[1, 2, 4], [0, 2, 3], [0, 1, 3, 4], [1, 2, 4], [0, 2, 3]];
export type MarcheState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; c: Carnet; ens: Enseigne[]; stock: number[][]; nature: number[][]; port: number[]; ecus: number[]; avis: { port: number; bien: number; n: number }[]; sujets: Topic[]; rapport: number[] };
export type MarcheChoice = { bien: number; vers: number; lots: number };
export type MarcheView = { round: number; rounds: number; hold: number; crowd: number; sujets: Sujet[]; ens: Enseigne[]; stock: number[][]; prix: number[][]; port: number[]; scores: number[]; /** Arrivages annoncés pour la manche suivante. */ avis: { port: number; bien: number; n: number }[]; open: number[]; mine: number | null };
export const prixDe = (r: Pick<R, "base" | "slope">, stock: number) => Math.max(1, Math.round(r.base + (8 - stock) * r.slope));
const sujet = (s: MarcheState, p: number) => s.sujets[(p + s.round * 2) % s.sujets.length]!;
const annonce = (s: MarcheState, r: Rng) => { s.avis = s.variant === "arrivages" ? [{ port: r.int(0, PORTS - 1), bien: r.int(0, BIENS - 1), n: r.pick([-5, 5, 6]) }] : []; };
export const marche: Engine<MarcheState, MarcheChoice, MarcheView, R> = {
  rules: MarcheRules, variants: ["routes", "arrivages"], seats: { min: 1, max: 30, fill: 5 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), g = regard(o as Depart<unknown>), pick = r.shuffle([0, 1, 2, 3, 4, 5]).slice(0, PORTS);
    // chaque port produit beaucoup d'un bien et manque d'un autre
    const give = r.shuffle([0, 1, 2, 3, r.int(0, 3)]), nature = give.map((b) => { const w = [0, 1, 2, 3].map(() => r.int(6, 9)); w[b] = r.int(13, 15); w[(b + r.int(1, 3)) % BIENS] = r.int(1, 3); return w; });
    const s: MarcheState = { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, c: carnet(o.seats.length), ens: pick.map((c) => g.cites[c]!.ens), stock: nature.map((w) => [...w]), nature, port: o.seats.map(() => 2), ecus: o.seats.map(() => 0), avis: [], sujets: drawTopics(o.topics, 11, r), rapport: o.seats.map(() => 0) };
    annonce(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: () => null,
  check(s, i, raw) { const bien = nombre(raw, "bien", BIENS), vers = nombre(raw, "vers", PORTS), lots = nombre(raw, "lots", s.r.hold + 1); if (!lots) throw new RuleError("invalide"); if (!ROUTES[s.port[i]!]!.includes(vers)) throw new RuleError("port-trop-loin"); if (s.stock[s.port[i]!]![bien]! < lots) throw new RuleError("port-a-sec"); return { bien, vers, lots }; },
  demand: (s, _i, c) => ({ topic: sujet(s, c.vers).id, difficulty: dur(s.base, c.lots > 2 ? 1 : 0) }),
  bot(s, i, r) {
    const p = s.port[i]!, opts = ROUTES[p]!.flatMap((vers) => [0, 1, 2, 3].filter((b) => s.stock[p]![b]! >= 1).map((bien) => ({ vers, bien, v: prixDe(s.r, s.stock[vers]![bien]!) - prixDe(s.r, s.stock[p]![bien]!) + r.next() * 4 }))); const b = mieux(opts, (x) => x.v, r);
    return { bien: b.bien, vers: b.vers, lots: Math.max(1, Math.min(s.stock[p]![b.bien]!, b.v > 3 ? r.int(2, s.r.hold) : 1, s.r.hold)) };
  },
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], price = s.stock.map((w) => w.map((x) => prixDe(s.r, x))); noter(s.c, moves, () => true, ev);
    for (const a of s.avis) { s.stock[a.port]![a.bien] = clamp(s.stock[a.port]![a.bien]! + a.n, 0, 20); ev.push({ k: a.n > 0 ? "arrivage" : "penurie", t: a.port, o: a.bien, n: Math.abs(a.n) }); }
    const ok = moves.filter((m) => m.choice && hit(m));
    for (const m of ok) {
      const { bien, vers, lots } = m.choice!, from = s.port[m.seat]!, rivals = ok.filter((x) => x !== m && x.choice!.vers === vers && x.choice!.bien === bien).length, sale = Math.max(1, price[vers]![bien]! - Math.min(4, rivals * s.r.crowd)), gain = lots * (sale - price[from]![bien]!);
      s.ecus[m.seat] = Math.max(0, s.ecus[m.seat]! + gain); s.rapport[m.seat]! += Math.max(0, gain); s.port[m.seat] = vers; s.stock[from]![bien] = clamp(s.stock[from]![bien]! - lots, 0, 20); s.stock[vers]![bien] = clamp(s.stock[vers]![bien]! + lots, 0, 20); ev.push({ k: "voyage", s: m.seat, o: bien, t: vers, n: gain });
    }
    // chaque port retrouve peu à peu ce que son île produit
    s.stock = s.stock.map((w, p) => w.map((x, b) => { const n = s.nature[p]![b]!; return x < n ? Math.min(n, x + s.r.back) : Math.max(n, x - s.r.back); }));
    if (s.round >= s.rounds) return { state: s, events: ev, outcome: finRang(s.c, s.ecus, (i) => i, Math.max(1, Math.ceil(s.ecus.length / 2)), "bonnes-routes", "cale-vide") };
    s.round++; annonce(s, r); return { state: s, events: ev, outcome: null };
  },
  view: (s, seat) => ({ round: s.round, rounds: s.rounds, hold: s.r.hold, crowd: s.r.crowd, sujets: sujets(Array.from({ length: PORTS }, (_, p) => sujet(s, p))), ens: s.ens, stock: s.stock.map((w) => [...w]), prix: s.stock.map((w) => w.map((x) => prixDe(s.r, x))), port: [...s.port], scores: [...s.ecus], avis: s.avis.map((a) => ({ ...a })), open: seat === null ? [] : [...ROUTES[s.port[seat]!]!], mine: seat }),
};
export const apportMarche = (s: MarcheState, i: number): Apport[] => (s.rapport[i]! > 0 ? [{ k: "tresor", i: 0, n: Math.min(s.c.justes[i]!, Math.ceil(s.rapport[i]! / 8)) }] : []);
