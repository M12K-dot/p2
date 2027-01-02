/**
 * La Guerre des frontières. Quatre camps, des bornes qu'on déplace, des traités qu'on signe.
 *
 * On prend une province libre ou voisine ; une province gardée en demande deux. On peut aussi
 * garder la sienne. En même temps que son coup, on tend la main à un camp : si les deux camps se la
 * tendent, à la même manche ou d'une manche à l'autre, un traité les lie. Tant qu'il tient, ils ne
 * peuvent plus s'attaquer et chacun gagne un point par frontière commune, s'il a réussi à cette manche.
 * Une main ne se tend que par une bonne réponse. « Sans traité long » : ils durent moins, et rapportent double.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, field, hit, type Engine, type Ev } from "../moteur";
import { RuleError } from "../moteur";
import { COULEURS, ask, bilan, caseOf, choisir, coeur, flou, memeCouleur, nCouleurs, parQuatre, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, voisines, type Carte } from "./plan";

export const FrontieresRules = z.object({ ...rounds(9, 6), /** Manches que dure un traité. */ pact: z.int().min(1).max(8).default(3), /** Points les plus hauts qu'un traité rapporte par manche. */ trade: z.int().min(0).max(6).default(2) });
type R = z.infer<typeof FrontieresRules>;
type Traite = { a: number; b: number; until: number };
export type FrontieresState = Coeur & { r: R; guard: boolean[]; pacts: Traite[]; /** Mains tendues à la manche d'avant : qui, à qui. */ hands: { from: number; to: number }[]; gold: number[]; size: number };
export type FrontieresChoice = { at: number; hand?: number };
export type FrontieresView = Base & { guard: boolean[]; pacts: { a: number; b: number; left: number }[]; hands: { from: number; to: number }[]; gold: number[]; trade: number };

const bound = (s: FrontieresState, a: number, b: number) => s.pacts.some((p) => p.until >= s.round && ((p.a === a && p.b === b) || (p.a === b && p.b === a)));
const lands = (s: FrontieresState) => Array.from({ length: nCouleurs(s) }, (_, c) => s.own.filter((o) => o === c).length);
const totals = (s: FrontieresState) => lands(s).map((n, c) => n + s.gold[c]!);
const open = (s: FrontieresState, c: number) => { const near = voisines(s.carte); return s.own.flatMap((o, i) => (o === c ? (s.guard[i] ? [] : near[i]!.some((j) => s.own[j]! >= 0 && s.own[j] !== c) ? [i] : []) : near[i]!.some((j) => s.own[j] === c) && (o === LIBRE || !bound(s, o, c)) ? [i] : [])); };
const anywhere = (s: FrontieresState, c: number) => { const l = open(s, c); return l.length ? l : s.own.flatMap((o, i) => (o === LIBRE ? [i] : [])); };
const shared = (s: FrontieresState, a: number, b: number) => { const near = voisines(s.carte); return s.own.reduce((n, o, i) => n + (o === a && near[i]!.some((j) => s.own[j] === b) ? 1 : 0), 0); };

export const frontieres: Engine<FrontieresState, FrontieresChoice, FrontieresView, R> = {
  rules: FrontieresRules, variants: ["classique", "courts"], seats: { min: 3, max: 24, fill: 4 }, teams: 0, room: parQuatre(24),
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, [w, h] = n <= 4 ? [7, 7] : n <= 12 ? [9, 8] : [11, 10], carte: Carte = { forme: "ruche", w, h }, base = coeur(o, r, carte, o.seats.map((_, i) => i % COULEURS)), s: FrontieresState = { ...base, r: o.rules, guard: base.own.map(() => false), pacts: [], hands: [], gold: [], size: 0 };
    s.gold = Array.from({ length: nCouleurs(s) }, () => 0); const at = (x: number, y: number) => y * w + x, e = w > 8 ? 1 : 0;
    [at(e, h - 1 - e), at(w - 1 - e, e), at(e, e), at(w - 1 - e, h - 1 - e)].slice(0, nCouleurs(s)).forEach((x, c) => { s.own[x] = c; for (const j of voisines(carte)[x]!.slice(0, 2)) s.own[j] = c; });
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: () => true, camp: (s, i) => s.col[i]!, shares: memeCouleur,
  check(s, i, raw) {
    const at = caseOf(s, raw), c = s.col[i]!, o = s.own[at]!, h = field(raw, "hand"); refuse(o < 0 || o === c || !bound(s, o, c), "sous-traite"); refuse(o !== c || !s.guard[at], "deja-gardee"); refuse(anywhere(s, c).includes(at), "trop-loin-des-tiennes");
    if (h === undefined || h === null) return { at }; if (typeof h !== "number" || !Number.isInteger(h) || h < 0 || h >= nCouleurs(s) || h === c) throw new RuleError("main-impossible"); refuse(!bound(s, h, c), "deja-traite"); return { at, hand: h };
  },
  demand: (s, i, c) => ask(s, c.at, s.own[c.at]! >= 0 && s.own[c.at] !== s.col[i] ? 1 : 0),
  bot(s, i, r) {
    const c = s.col[i]!, near = voisines(s.carte), t = totals(s), top = t.indexOf(Math.max(...t)), foes = t.map((_, k) => k).filter((k) => k !== c && !bound(s, k, c)), asked = s.hands.find((h) => h.to === c && foes.includes(h.from))?.from;
    const at = choisir(r, anywhere(s, c), (x) => { const o = s.own[x]!; return o === c ? 0.8 : o === LIBRE ? 1.2 + 0.2 * near[x]!.filter((j) => s.own[j]! >= 0 && s.own[j] !== c).length : (o === top ? 1.6 : 1.2) - (s.guard[x] ? 0.8 : 0); }, flou(s, i, 3)), rest = foes.filter((k) => k !== top && shared(s, c, k) > 0);
    const hand = asked !== undefined && r.next() < 0.85 ? asked : rest.length && r.next() < 0.5 ? r.pick(rest) : undefined;
    return hand === undefined ? { at } : { at, hand };
  },
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [], good = moves.filter((m) => m.choice && hit(m)); rates(s, moves, ev);
    const was = [...s.own], held = [...s.guard];
    for (const at of [...new Set(good.map((m) => m.choice!.at))].sort((a, b) => a - b)) {
      const here = good.filter((m) => m.choice!.at === at), o = was[at]!, mine = here.filter((m) => s.col[m.seat] === o), by = new Map<number, typeof here>(); for (const m of here) if (s.col[m.seat] !== o) by.set(s.col[m.seat]!, [...(by.get(s.col[m.seat]!) ?? []), m]);
      const row = [...by].map(([c, ms]) => ({ c, ms, n: ms.length, f: ms.reduce((a, m) => a + m.strength, 0) })).sort((a, b) => b.n - a.n || b.f - a.f || a.c - b.c), a = row[0], b = row[1];
      if (mine.length) { s.guard[at] = true; for (const m of mine) { s.points[m.seat]! += 6; ev.push({ k: "garde", s: m.seat, t: at }); } }
      if (!a) continue;
      if (b && b.n === a.n && Math.abs(b.f - a.f) < 1e-9) { ev.push({ k: "litige", t: at }); continue; }
      for (const x of row.slice(1)) for (const m of x.ms) ev.push({ k: "devance", s: m.seat, t: at });
      const wall = Number(held[at]) + mine.length;
      if (a.n <= wall) { if (held[at]) s.guard[at] = mine.length > 0; for (const m of a.ms) { s.points[m.seat]! += 4; ev.push({ k: "borne-tient", s: m.seat, t: at }); } continue; }
      s.own[at] = a.c; s.guard[at] = false; for (const m of a.ms) { s.points[m.seat]! += 10; ev.push({ k: o >= 0 ? "borne" : "pose", s: m.seat, t: at, ...(o >= 0 ? { o } : {}) }); }
    }
    const hands = [...new Map(good.filter((m) => m.choice!.hand !== undefined).map((m) => [`${s.col[m.seat]}>${m.choice!.hand}`, { from: s.col[m.seat]!, to: m.choice!.hand!, s: m.seat }])).values()], long = s.variant === "courts" ? Math.max(1, s.r.pact - 1) : s.r.pact;
    for (const h of hands) {
      const back = [...hands, ...s.hands].some((x) => x.from === h.to && x.to === h.from); if (!back) { ev.push({ k: "main", s: h.s, o: h.to }); continue; }
      if (s.pacts.some((p) => p.until > s.round && ((p.a === h.from && p.b === h.to) || (p.a === h.to && p.b === h.from)))) continue;
      s.pacts.push({ a: h.from, b: h.to, until: s.round + long }); ev.push({ k: "traite", s: h.s, o: h.from, t: h.to, n: long });
    }
    s.hands = hands.filter((h) => !s.pacts.some((p) => p.until > s.round && ((p.a === h.from && p.b === h.to) || (p.a === h.to && p.b === h.from)))).map(({ from, to }) => ({ from, to }));
    for (const p of s.pacts) if (p.until >= s.round && s.r.trade) { const n = Math.min(s.r.trade, shared(s, p.a, p.b), shared(s, p.b, p.a)) * (s.variant === "courts" ? 2 : 1); const paid = [p.a, p.b].filter((c) => n && good.some((m) => s.col[m.seat] === c)); for (const c of paid) s.gold[c]! += n; if (paid.length) ev.push({ k: "caravane", o: paid[0]!, ...(paid.length > 1 ? { t: paid[1]! } : {}), n }); }
    for (const p of s.pacts) if (p.until === s.round) ev.push({ k: "traite-fini", o: p.a, t: p.b });
    s.pacts = s.pacts.filter((p) => p.until > s.round);
    const done = s.round >= s.rounds; if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: bilan(s, totals(s), { reason: "frontieres" }) };
  },
  view: (s, i) => ({ ...vue(s, i, i === null ? [] : anywhere(s, s.col[i]!), totals(s)), guard: [...s.guard], pacts: s.pacts.map((p) => ({ a: p.a, b: p.b, left: p.until - s.round + 1 })), hands: s.hands.map((h) => ({ ...h })), gold: [...s.gold], trade: s.r.trade }),
};
