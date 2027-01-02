/**
 * La Production sous pression. Une commande passe par trois postes : la COUPE (remettre les étapes à leur place),
 * l'ÉMAIL (donner à chaque élément sa couleur, donc sa réponse), le FOUR (repérer ce qui est fêlé). Chaque poste a
 * son sablier, compté en manches. Ce qui n'est pas fait quand il est vide part fêlé au poste suivant.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { bras, carte, ensemble, juste, lit, mains, options, piece, stockDe, type Carte, type Main, type Piece } from "./etabli";
import { POSTES } from "./listes";
import type { Stock } from "./matiere";

export const PressionRules = z.object({ sand: z.int().min(2).max(5).default(3), shortSand: z.int().min(2).max(4).default(2), load: z.number().min(0.5).max(3).default(1.25), cracks: z.number().min(0).max(0.8).default(0.34), job: z.int().min(0).max(20).default(4), grain: z.int().min(0).max(20).default(3), done: z.int().min(0).max(60).default(20) });
type R = z.infer<typeof PressionRules>;
type Tache = { n: number; /** Coupe : [méthode, place]. Email : fait. Four : pièce. */ m?: number; rang?: number; f?: number; p?: Piece; opts: string[]; good: number; by: number | null };
export type PressionState = { r: R; variant: string; base: Difficulty; stock: Stock; postes: Tache[][]; at: number; grain: number; sand: number; felures: number; max: number; round: number; seats: (Main & { points: number })[]; over: boolean };
export type PressionChoice = { tache: number; rep: number };
export type PressionView = { poste: number; grain: number; sand: number; felures: number; max: number; taches: { ask: string; dit: string; /** Coupe : numéro de la place à remplir. */ rang: number | null; opts: string[]; subject: string; notion: string; faite: boolean; by: number | null }[]; faites: number[]; totaux: number[]; points: number[] };

export const pression: Engine<PressionState, PressionChoice, PressionView, R> = {
  rules: PressionRules, variants: ["classique", "sablier-fin"], seats: { min: 1, max: 6, fill: 3 }, teams: 0,
  stock: () => ({ notions: 5, faits: 4, methodes: 2 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), seats = mains(o), sand = Math.max(2, (o.short ? o.rules.shortSand : o.rules.sand) - Number(o.variant === "sablier-fin" && !o.short)), load = Math.max(2, Math.round(bras(seats) * sand * 0.52 * o.rules.load));
    const places = r.shuffle(stock.methodes.flatMap((m, k) => m.steps.map((_, rang) => ({ m: k, rang })))), coupe = places.slice(0, load).map(({ m, rang }): Tache => { const x = stock.methodes[m]!, right = x.steps[rang]!, opts = r.shuffle([right, ...r.shuffle(x.steps.filter((y) => y !== right)).slice(0, 3)]); return { n: x.n, m, rang, opts, good: opts.indexOf(right), by: null }; });
    const faits = r.shuffle(stock.faits.map((_, i) => i)), f = (i: number) => faits[i % faits.length]!;
    const email = Array.from({ length: load }, (_, i): Tache => { const x = stock.faits[f(i)]!; return { n: x.n, f: f(i), ...options(x, r), by: null }; }), four = Array.from({ length: load }, (_, i): Tache => { const p = piece(stock, f(load + i), r.next() < 0.5, r); return { n: stock.faits[p.f]!.n, p, opts: [], good: juste(p) ? 0 : 1, by: null }; });
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, postes: [coupe, email, four], at: 0, grain: 1, sand, felures: 0, max: Math.floor((coupe.length + load * 2) * o.rules.cracks), round: 1, seats: seats.map((m) => ({ ...m, points: 0 })), over: false };
  },
  clock: (s) => ({ round: s.at * s.sand + s.grain, rounds: s.sand * POSTES.length }),
  active: () => true,
  check(s, _i, raw) { const t = s.postes[s.at]!, tache = asIndex(field(raw, "tache"), t.length); if (t[tache]!.by !== null) throw new RuleError("tache-faite"); return { tache, rep: asIndex(field(raw, "rep"), Math.max(2, t[tache]!.opts.length)) }; },
  demand: (s, _i, c) => ({ topic: s.stock.notions[s.postes[s.at]![c.tache]!.n]!.topic, difficulty: s.base }),
  bot(s, i, r) { const t = s.postes[s.at]!, left = t.map((_, k) => k).filter((k) => t[k]!.by === null), tache = left[i % left.length]!, x = t[tache]!, n = Math.max(2, x.opts.length); return { tache, rep: lit(s.seats[i]!, r) ? x.good : (x.good + r.int(1, n - 1)) % n }; },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], t = s.postes[s.at]!;
    for (const m of moves) {
      const c = m.choice; if (!c) continue; if (!hit(m)) { ev.push({ k: "geste-rate", s: m.seat, to: [m.seat] }); continue; }
      const x = t[c.tache]!; if (c.rep !== x.good) { ev.push({ k: "mal-regle", s: m.seat, t: c.tache, to: [m.seat] }); continue; }
      s.seats[m.seat]!.points += s.r.job; if (x.by === null) x.by = m.seat; ev.push({ k: "tache", s: m.seat, t: c.tache, n: s.at });
    }
    const left = t.filter((x) => x.by === null).length; s.round++;
    if (left && s.grain < s.sand) { s.grain++; return { state: s, events: ev, outcome: null }; }
    if (left) { s.felures += left; ev.push({ k: "sable-vide", n: left, t: s.at }); } else { const g = s.sand - s.grain; for (const x of s.seats) if (x.points) x.points += g * s.r.grain; ev.push({ k: "poste-fini", n: g, t: s.at }); }
    // trop de fêlures : inutile d'allumer le four
    if (s.at + 1 < s.postes.length && s.felures <= s.max) { s.at++; s.grain = 1; return { state: s, events: ev, outcome: null }; }
    s.over = true; const won = s.felures <= s.max && s.seats.some((x) => x.points > 0); if (won) for (const x of s.seats) x.points += s.r.done; ev.push({ k: won ? "fournee" : "fournee-perdue", n: s.felures });
    return { state: s, events: ev, outcome: ensemble(s.seats.map((x) => x.points), won, "fournee", "fournee-perdue", 1 + Number(s.felures <= s.max / 2) + Number(s.felures === 0)) };
  },
  view(s) {
    return {
      poste: s.at, grain: s.grain, sand: s.sand, felures: s.felures, max: s.max, faites: s.postes.map((t) => t.filter((x) => x.by !== null).length), totaux: s.postes.map((t) => t.length), points: s.seats.map((x) => x.points),
      taches: s.postes[s.at]!.map((x) => { const n = s.stock.notions[x.n]!, c: Pick<Carte, "ask" | "left" | "right"> = x.p ? carte(s.stock, x.p) : x.f !== undefined ? { ask: s.stock.faits[x.f]!.ask, left: s.stock.faits[x.f]!.left, right: "" } : { ask: s.stock.methodes[x.m!]!.ask, left: "", right: "" }; return { ask: c.ask, dit: c.right ? `${c.left} → ${c.right}` : c.left, rang: x.rang === undefined ? null : x.rang + 1, opts: [...x.opts], subject: n.subject, notion: n.label, faite: x.by !== null, by: x.by }; }),
    };
  },
};
