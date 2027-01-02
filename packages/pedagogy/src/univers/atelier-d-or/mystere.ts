/**
 * Le Produit mystère. Sous la cloche, une notion du programme. Chaque bonne réponse soulève un bocal : un échantillon
 * de la notion, pour soi seul. Dès qu'on croit savoir, on nomme. Moins on a goûté, plus on gagne ; se tromper coûte un
 * essai. Trois produits par partie, les mêmes pour tous.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { carte, faitsNotion, lit, mains, seuil, stockDe, type Carte, type Main } from "./etabli";
import { BOCAUX } from "./listes";
import type { Stock } from "./matiere";

export const MystereRules = z.object({ products: z.int().min(2).max(4).default(3), shortProducts: z.int().min(1).max(3).default(2), names: z.int().min(4).max(10).default(8), turns: z.int().min(3).max(7).default(4), tries: z.int().min(1).max(3).default(2), top: z.int().min(6).max(30).default(12), taste: z.int().min(0).max(6).default(2), slip: z.int().min(0).max(6).default(3) });
type R = z.infer<typeof MystereRules>;
type Etabli = { gouts: number[]; faux: number[]; trouve: number | null };
export type MystereState = { r: R; variant: string; base: Difficulty; stock: Stock; noms: number[]; produits: { n: number; bocaux: number[] }[]; at: number; turn: number; seats: (Main & { points: number; table: Etabli[] })[]; over: boolean };
export type MystereChoice = { gouter: number } | { nommer: number };
export type MystereView = { produit: number; produits: number; turn: number; turns: number; noms: string[]; bocaux: (Omit<Carte, "subject" | "notion"> | null)[]; faux: number[]; essais: number; trouve: boolean; prix: number; points: number[]; trouves: boolean[]; /** Le produit d'avant, dévoilé. */ devoile: { nom: number; gouts: number | null } | null };
const ferme = (s: MystereState, x: Etabli) => x.trouve !== null || x.faux.length >= s.r.tries;
const prix = (s: MystereState, x: Etabli) => Math.max(3, s.r.top - s.r.taste * x.gouts.length - s.r.slip * x.faux.length);

export const mystere: Engine<MystereState, MystereChoice, MystereView, R> = {
  rules: MystereRules, variants: ["classique", "premier-bocal-offert"], seats: { min: 1, max: 16, fill: 3 }, teams: 0,
  stock: (o) => ({ notions: o.rules.names, faits: 3, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), noms = r.shuffle(stock.notions.map((_, i) => i)).slice(0, o.rules.names), k = Math.min(o.short ? o.rules.shortProducts : o.rules.products, noms.length), caches = r.shuffle(noms).slice(0, k);
    const produits = caches.map((n) => { const f = r.shuffle(faitsNotion(stock, n)); return { n, bocaux: Array.from({ length: Math.min(BOCAUX, f.length) }, (_, i) => f[i]!) }; });
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, noms, produits, at: 0, turn: 1, seats: mains(o).map((m) => ({ ...m, points: 0, table: produits.map(() => ({ gouts: o.variant === "premier-bocal-offert" ? [0] : [], faux: [], trouve: null })) })), over: false };
  },
  clock: (s) => ({ round: s.at * s.r.turns + s.turn, rounds: s.produits.length * s.r.turns }),
  active: (s, i) => !ferme(s, s.seats[i]!.table[s.at]!),
  check(s, i, raw) {
    const x = s.seats[i]!.table[s.at]!, g = field(raw, "gouter"); if (g !== undefined) { const k = asIndex(g, s.produits[s.at]!.bocaux.length); if (x.gouts.includes(k)) throw new RuleError("deja-goute"); return { gouter: k }; }
    const n = asIndex(field(raw, "nommer"), s.noms.length); if (x.faux.includes(n)) throw new RuleError("deja-nomme"); return { nommer: n };
  },
  // la matière tourne : la question ne trahit pas ce qui est sous la cloche
  demand: (s) => ({ topic: null, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.seats[i]!, x = me.table[s.at]!, p = s.produits[s.at]!, good = s.noms.indexOf(p.n), shut = p.bocaux.map((_, k) => k).filter((k) => !x.gouts.includes(k)), sure = x.gouts.length * (0.2 + 0.35 * me.skill);
    if (shut.length && (x.gouts.length === 0 || (r.next() > sure && s.turn < s.r.turns))) return { gouter: shut[0]! };
    if (x.gouts.length && (lit(me, r) || r.next() < 0.3) && !x.faux.includes(good)) return { nommer: good }; return { nommer: r.pick(s.noms.map((_, k) => k).filter((k) => !x.faux.includes(k))) };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], p = s.produits[s.at]!;
    for (const m of moves) {
      const me = s.seats[m.seat]!, x = me.table[s.at]!, c = m.choice; if (!c) continue; if (!hit(m)) { ev.push({ k: "couvercle-colle", s: m.seat, to: [m.seat] }); continue; }
      if ("gouter" in c) { x.gouts.push(c.gouter); ev.push({ k: "goute", s: m.seat, t: c.gouter }); continue; }
      if (s.noms[c.nommer] === p.n) { const g = prix(s, x); x.trouve = g; me.points += g; ev.push({ k: "nomme", s: m.seat, n: g }); } else { x.faux.push(c.nommer); ev.push({ k: "pas-ca", s: m.seat, t: c.nommer, n: s.r.tries - x.faux.length, to: [m.seat] }); }
    }
    if (s.turn < s.r.turns && s.seats.some((x) => !ferme(s, x.table[s.at]!))) { s.turn++; return { state: s, events: ev, outcome: null }; }
    ev.push({ k: "cloche-levee", t: s.noms.indexOf(p.n) }); if (s.at + 1 < s.produits.length) { s.at++; s.turn = 1; return { state: s, events: ev, outcome: null }; }
    s.over = true; const pts = s.seats.map((x) => x.points), got = s.seats.map((x) => x.table.filter((t) => t.trouve !== null).length), goal = Math.floor(s.produits.length / 2) + 1;
    return { state: s, events: ev, outcome: seuil(pts, got.map((g) => g >= goal), "nez-fin", "nez-bouche", (i) => 1 + Number(got[i] === s.produits.length) + Number(pts[i]! >= s.produits.length * (s.r.top - 2 * s.r.taste))) };
  },
  view(s, seat) {
    const p = s.produits[s.at]!, x = seat === null ? null : s.seats[seat]!.table[s.at]!, last = s.over ? s.at : s.at - 1, d = last >= 0 ? s.produits[last]! : null;
    return {
      produit: s.at + 1, produits: s.produits.length, turn: s.turn, turns: s.r.turns, noms: s.noms.map((n) => s.stock.notions[n]!.label), bocaux: p.bocaux.map((f, k) => { if (!x?.gouts.includes(k) && !s.over) return null; const { ask, left, right } = carte(s.stock, { f, w: -1 }); return { ask, left, right }; }),
      faux: [...(x?.faux ?? [])], essais: x ? s.r.tries - x.faux.length : s.r.tries, trouve: x?.trouve != null, prix: x ? prix(s, x) : s.r.top, points: s.seats.map((y) => y.points), trouves: s.seats.map((y) => y.table[s.at]!.trouve !== null), devoile: d && { nom: s.noms.indexOf(d.n), gouts: seat === null ? null : s.seats[seat]!.table[last]!.gouts.length },
    };
  },
};
