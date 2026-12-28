/**
 * La Course aux ressources (territoire). Des gisements limités, plusieurs villages.
 *
 * Dix-neuf terrains en nid d'abeille. On creuse à côté de ses fanions, et un fanion s'ajoute là où
 * l'on a creusé : c'est ainsi qu'un village avance. Chaque terrain s'épuise. Creuser chez un
 * voisin est permis, mais son village reçoit une part. Le cœur de la carte garde l'étincelite,
 * rare et lourde. Ce qui compte à la fin : les unités, et surtout les lots des quatre matières.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, levelOf, sum, type Engine, type Ev, type Topic } from "../moteur";
import { bilan, flag, place, type Place } from "./commun";

export const RessourcesRules = z.object({
  rounds: z.int().min(5).max(14).default(9), shortRounds: z.int().min(4).max(10).default(6),
  dig: z.int().min(1).max(8).default(4), deposit: z.int().min(3).max(20).default(9), lot: z.int().min(0).max(30).default(8), rare: z.int().min(1).max(10).default(3), toll: z.int().min(0).max(4).default(1),
});
type R = z.infer<typeof RessourcesRules>;
export const GISEMENTS = ["bois", "cuivre", "charbon", "sel", "etincelite"] as const;
/** Les 19 terrains, en coordonnées d'hexagone. */
export const HEXES: readonly (readonly [q: number, r: number])[] = [-2, -1, 0, 1, 2].flatMap((r) => [-2, -1, 0, 1, 2].filter((q) => Math.abs(q + r) <= 2).map((q) => [q, r] as const));
export const beside = (a: number): number[] => { const [q, r] = HEXES[a]!; return HEXES.flatMap(([x, y], i) => (i !== a && Math.max(Math.abs(x - q), Math.abs(y - r), Math.abs(x + y - q - r)) === 1 ? [i] : [])); };
const at = (q: number, r: number) => HEXES.findIndex(([x, y]) => x === q && y === r);
/** Les villages, au bord de la carte, à égale distance du cœur : deux, trois ou quatre selon le nombre de joueurs. */
const SITES: Record<number, readonly number[]> = { 2: [at(0, -2), at(0, 2)], 3: [at(0, -2), at(2, 0), at(-2, 2)], 4: [at(0, -2), at(0, 2), at(-2, 1), at(2, -1)] };
const CORE = at(0, 0);
type Hex = { kind: number; qty: number; max: number; flags: number[] };
export type RessourcesState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; topics: Topic[]; hexes: Hex[]; villages: { at: number; stock: number[]; size: number }[]; of: number[]; agents: { dug: number; right: number }[] };
export type RessourcesChoice = { at: number } | { troc: number };
export type RessourcesView = {
  round: number; rounds: number; kinds: Place[]; hexes: { kind: number; qty: number; max: number; flags: number[]; village: number | null }[]; villages: { stock: number[]; lots: number; score: number; members: number[] }[];
  mine: number | null; reach: number[]; /** Matières que l'on peut fabriquer en troquant deux unités d'une autre. */ troc: number[]; agents: { dug: number }[];
};
const lots = (v: { stock: number[] }) => Math.min(...v.stock.slice(0, 4));
const score = (s: RessourcesState, v: { stock: number[] }) => sum(v.stock.slice(0, 4)) + v.stock[4]! * s.r.rare + lots(v) * s.r.lot;
const reach = (s: RessourcesState, v: number) => s.hexes.flatMap((h, i) => (h.qty > 0 && (h.flags.includes(v) || beside(i).some((x) => x === s.villages[v]!.at || s.hexes[x]!.flags.includes(v))) ? [i] : []));
const rich = (v: { stock: number[] }) => { const four = v.stock.slice(0, 4), top = Math.max(...four); return top >= 3 ? four.indexOf(top) : -1; };
const swaps = (s: RessourcesState, v: number) => { const from = rich(s.villages[v]!); return from < 0 ? [] : [0, 1, 2, 3].filter((k) => s.villages[v]!.stock[k]! < s.villages[v]!.stock[from]! - 1); };

export const ressources: Engine<RessourcesState, RessourcesChoice, RessourcesView, R> = {
  rules: RessourcesRules, variants: ["classique", "terre-pauvre"], seats: { min: 1, max: 40, fill: 3 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = Math.min(4, Math.max(2, o.seats.length)), of = o.seats.map((_, i) => i % n), sites = SITES[n]!, ring = HEXES.map((_, i) => i).filter((i) => i !== CORE && !sites.includes(i));
    // autant de terrains de chaque matière, et chaque village en a deux différents à sa porte
    let kinds: number[] = [];
    for (let k = 0; k < 60; k++) { kinds = r.shuffle(ring.map((_, i) => i % 4)); if (sites.every((v) => new Set(beside(v).filter((x) => ring.includes(x)).map((x) => kinds[ring.indexOf(x)])).size >= 2)) break; }
    const qty = o.variant === "terre-pauvre" ? Math.max(3, Math.round(o.rules.deposit * 0.6)) : o.rules.deposit;
    return {
      r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, 5, r), of,
      hexes: HEXES.map((_, i) => { const v = sites.indexOf(i); if (v >= 0) return { kind: 0, qty: 0, max: 0, flags: [v] }; const kind = i === CORE ? 4 : kinds[ring.indexOf(i)]!, q = i === CORE ? qty : qty + r.int(-2, 2); return { kind, qty: q, max: q, flags: [] }; }),
      villages: Array.from({ length: n }, (_, v) => ({ at: sites[v]!, stock: [0, 0, 0, 0, 0], size: of.filter((x) => x === v).length || 1 })), agents: o.seats.map(() => ({ dug: 0, right: 0 })),
    };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: () => true,
  check(s, i, raw) {
    const v = s.of[i]!;
    if (field(raw, "troc") !== undefined) { const k = asIndex(field(raw, "troc"), 4); if (!swaps(s, v).includes(k)) throw new RuleError("troc-impossible"); return { troc: k }; }
    const x = asIndex(field(raw, "at"), HEXES.length);
    if (!reach(s, v).includes(x)) throw new RuleError(s.hexes[x]!.qty ? "trop-loin-a-pied" : "epuise");
    return { at: x };
  },
  demand: (s, _i, c) => ("troc" in c ? { topic: null, difficulty: levelOf(s.base - 1) } : { topic: s.topics[s.hexes[c.at]!.kind]!.id, difficulty: levelOf(s.base + (s.hexes[c.at]!.kind === 4 ? 1 : 0)) }),
  bot(s, i, r) {
    const v = s.of[i]!, me = s.villages[v]!, open = reach(s, v), sw = swaps(s, v), low = Math.min(...me.stock.slice(0, 4)), want = (k: number) => (k === 4 ? 2.4 : me.stock[k] === low ? 3 : 1);
    if (!open.length || (sw.length && s.round >= s.rounds - 1 && r.next() < 0.5)) { const k = sw.find((x) => me.stock[x] === low) ?? sw[0]; if (k !== undefined) return { troc: k }; }
    if (!open.length) return { at: open[0] ?? s.hexes.findIndex((h) => h.qty > 0) };
    const w = open.map((x) => want(s.hexes[x]!.kind) * (1 + Math.min(1, s.hexes[x]!.qty / 6))); let x = r.next() * sum(w);
    for (let k = 0; k < open.length; k++) if ((x -= w[k]!) < 0) return { at: open[k]! };
    return { at: open[0]! };
  },
  shares: (s, a, b) => s.of[a] === s.of[b],
  /** Ceux du même village. */
  camp: (s, i) => s.of[i]!,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], n = s.villages.length;
    for (const m of moves) if (m.choice) { if (hit(m)) s.agents[m.seat]!.right++; if ("troc" in m.choice) {
      const v = s.of[m.seat]!, me = s.villages[v]!, from = rich(me), to = m.choice.troc;
      if (hit(m) && from >= 0 && from !== to) { me.stock[from]! -= 2; me.stock[to]! += 1; ev.push({ k: "troc", s: m.seat, o: from, t: to }); } else ev.push({ k: "troc-rate", s: m.seat });
    } else if (!hit(m)) ev.push({ k: "creuse-rate", s: m.seat, t: m.choice.at }); }
    s.hexes.forEach((h, x) => {
      const here = moves.filter((m) => m.choice && "at" in m.choice && m.choice.at === x && hit(m)); if (!here.length || !h.qty) return;
      // la part d'un village est la moyenne de ses membres : un grand village ne creuse pas plus vite
      const wish = Array.from({ length: n }, (_, v) => { const mine = here.filter((m) => s.of[m.seat] === v); return mine.length ? Math.max(1, Math.round((s.r.dig * sum(mine.map((m) => m.strength))) / s.villages[v]!.size)) : 0; }), total = sum(wish);
      const got = total <= h.qty ? wish : wish.map((w) => Math.floor((w * h.qty) / total)); let left = Math.min(h.qty, total) - sum(got);
      for (const v of r.shuffle(wish.map((_, v) => v).filter((v) => wish[v]! > got[v]!))) if (left > 0) { got[v]!++; left--; }
      const owners = [...h.flags]; h.qty -= sum(got);
      got.forEach((g, v) => {
        if (!g) return; s.villages[v]!.stock[h.kind]! += g; const mine = here.filter((m) => s.of[m.seat] === v), best = [...mine].sort((a, b) => b.strength - a.strength || a.seat - b.seat)[0]!;
        for (const m of mine) s.agents[m.seat]!.dug += Math.max(1, Math.round(g / mine.length));
        ev.push({ k: "creuse", s: best.seat, t: x, n: g });
        if (!h.flags.includes(v)) { h.flags.push(v); ev.push({ k: "fanion", s: best.seat, t: x }); }
        for (const w of owners) if (w !== v && !owners.includes(v) && s.r.toll) { s.villages[w]!.stock[h.kind]! += s.r.toll; ev.push({ k: "part", s: best.seat, o: w, t: x, n: s.r.toll }); }
      });
      if (h.qty === 0) ev.push({ k: "epuise", t: x });
    });
    if (s.round >= s.rounds || !s.hexes.some((h) => h.qty > 0)) return { state: s, events: ev, outcome: end(s) };
    s.round++;
    // un village encerclé de terrains vides pose un nouveau camp près du cœur
    for (let v = 0; v < n; v++) if (!reach(s, v).length) { const x = s.hexes.map((h, i) => ({ h, i })).filter((y) => y.h.qty > 0).sort((a, b) => b.h.qty - a.h.qty || a.i - b.i)[0]!; x.h.flags.push(v); ev.push({ k: "camp", o: v, t: x.i }); }
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const mine = seat === null ? null : s.of[seat]!;
    return {
      round: s.round, rounds: s.rounds, kinds: s.topics.map(place), hexes: s.hexes.map((h, i) => { const v = s.villages.findIndex((x) => x.at === i); return { kind: h.kind, qty: h.qty, max: h.max, flags: [...h.flags], village: v < 0 ? null : v }; }),
      villages: s.villages.map((v, i) => ({ stock: [...v.stock], lots: lots(v), score: score(s, v), members: s.of.flatMap((x, k) => (x === i ? [k] : [])) })), mine, reach: mine === null ? [] : reach(s, mine), troc: mine === null ? [] : swaps(s, mine), agents: s.agents.map((a) => ({ dug: a.dug })),
    };
  },
};
function end(s: RessourcesState) {
  const pts = s.villages.map((v) => score(s, v)), top = Math.max(...pts), won = (i: number) => top > 0 && pts[s.of[i]!] === top && s.agents[i]!.right > 0;
  return bilan({ reason: top > 0 ? "village-riche" : "terre-intacte", scores: s.of.map((v, i) => (s.agents[i]!.right || s.villages[v]!.size > 1 ? pts[v]! : 0)), won, more: (i) => Number(lots(s.villages[s.of[i]!]!) >= 2) + Number(s.agents[i]!.right >= s.round * 0.7), close: (i) => pts[s.of[i]!]! >= top * 0.8 && top > 0 });
}
