/**
 * La Grande carte. Un plateau immense pour deux classes.
 *
 * Des dizaines de provinces, une capitale de chaque côté. Une bonne réponse envoie des pierres
 * dans une province qui touche les tiennes ; il en faut plus quand les camps sont nombreux, et le
 * double pour reprendre une province tenue. À la fin, ne comptent que les provinces reliées à ta
 * capitale : couper une route vaut une bataille. Une ville vaut trois provinces. « Brouillard » :
 * les pierres de l'adversaire en chemin ne se voient pas.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { clone, hit, sum, type Engine, type Ev } from "../moteur";
import { ask, bilan, caseOf, choisir, coeur, flou, memeCouleur, meneurs, rates, refuse, rounds, vue, type Base, type Coeur } from "./commun";
import { LIBRE, voisines, type Carte } from "./plan";

export const CarteRules = z.object({ ...rounds(10, 7), /** Points d'une ville. */ city: z.int().min(1).max(10).default(3), /** Joueurs d'un camp pour une pierre de plus à réunir. */ crowd: z.int().min(4).max(40).default(9) });
type R = z.infer<typeof CarteRules>;
export type CarteState = Coeur & { r: R; push: [number, number][]; need: number; city: number[]; capital: [number, number] };
export type CarteChoice = { at: number };
export type CarteView = Base & { push: [number, number][]; need: number; city: number[]; /** Ce que vaut une ville. */ cityWorth: number; capital: number[]; /** Provinces reliées à leur capitale. */ linked: boolean[] };

/** Provinces d'un camp que des provinces amies relient à sa capitale. */
export function reliees(s: Pick<CarteState, "carte" | "own" | "capital">): boolean[] {
  const near = voisines(s.carte), out = s.own.map(() => false);
  s.capital.forEach((home, c) => { const q = [home]; out[home] = true; for (const x of q) for (const y of near[x]!) if (s.own[y] === c && !out[y]) { out[y] = true; q.push(y); } });
  return out;
}
const worth = (s: CarteState, i: number) => (s.capital.includes(i) || s.city.includes(i) ? s.r.city : 1);
const totals = (s: CarteState) => { const l = reliees(s); return [0, 1].map((c) => sum(s.own.map((o, i) => (o === c && l[i] ? worth(s, i) : 0)))); };
const open = (s: CarteState, c: number) => { const l = reliees(s), near = voisines(s.carte); return s.own.flatMap((o, i) => (o !== c && !s.capital.includes(i) && near[i]!.some((j) => s.own[j] === c && l[j]) ? [i] : [])); };

export const grandeCarte: Engine<CarteState, CarteChoice, CarteView, R> = {
  rules: CarteRules, variants: ["classique", "brouillard"], seats: { min: 1, max: 80, fill: 8 }, teams: 2,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, [w, h] = n <= 12 ? [9, 6] : n <= 30 ? [11, 7] : [12, 8], carte: Carte = { forme: "ruche", w, h }, base = coeur(o, r, carte, o.seats.map((x) => x.team), 6), mid = Math.floor(h / 2), size = w * h;
    const s: CarteState = { ...base, r: o.rules, push: base.own.map(() => [0, 0]), need: Math.max(1, Math.ceil(n / 2 / o.rules.crowd)), city: [], capital: [mid * w, mid * w - 1] };
    s.own[s.capital[0]] = 0; s.own[s.capital[1]] = 1; for (const c of [0, 1] as const) for (const j of voisines(carte)[s.capital[c]]!) s.own[j] = c;
    // des villes en miroir, loin des capitales
    const far = s.own.flatMap((x, i) => (x === LIBRE && i % w > 1 && i % w < w / 2 ? [i] : [])), pick = r.shuffle(far).slice(0, Math.round(size / 18)); s.city = [...pick, ...pick.map((i) => size - 1 - i)].filter((x, i, a) => a.indexOf(x) === i && s.own[x] === LIBRE).sort((a, b) => a - b);
    return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }), active: (s, i) => open(s, s.col[i]!).length > 0, shares: memeCouleur,
  check(s, i, raw) { const at = caseOf(s, raw), c = s.col[i]!; refuse(!s.capital.includes(at), "capitale"); refuse(s.own[at] !== c, "deja-a-toi"); refuse(open(s, c).includes(at), "pas-reliee"); return { at }; },
  demand: (s, _i, c) => ask(s, c.at, s.city.includes(c.at) ? 1 : 0),
  bot(s, i, r) {
    const c = s.col[i]! as 0 | 1, near = voisines(s.carte), foe = 1 - c;
    return { at: choisir(r, open(s, c), (at) => 1.2 * worth(s, at) + (s.own[at] === foe ? 0.4 + 0.5 * near[at]!.filter((j) => s.own[j] === foe).length * 0.4 : 1) + 1.1 * (s.push[at]![c] / s.need) + 0.25 * near[at]!.filter((j) => s.own[j] === c).length, flou(s, i, 3.2, 1)) };
  },
  resolve(prev, all) {
    const s = clone(prev), ev: Ev[] = [], was = reliees(s); const moves = meneurs(s, all, ev); rates(s, moves, ev);
    for (const m of moves) if (m.choice && hit(m)) { s.push[m.choice.at]![s.col[m.seat]! as 0 | 1]++; s.points[m.seat]! += 10; ev.push({ k: "renfort", s: m.seat, t: m.choice.at }); }
    s.push.forEach((p, at) => {
      const o = s.own[at]!, lead = p[0] - p[1], c = lead > 0 ? 0 : 1; if (!lead || o === c) return;
      if (Math.abs(lead) < s.need * (o === LIBRE ? 1 : 2)) return;
      s.own[at] = c; s.push[at] = [0, 0]; const who = moves.filter((m) => m.choice?.at === at && hit(m) && s.col[m.seat] === c); for (const m of who) s.points[m.seat]! += 5 * worth(s, at);
      ev.push({ k: s.city.includes(at) ? "ville" : "province", ...(who.length === 1 ? { s: who[0]!.seat } : {}), o: c, t: at });
    });
    const now = reliees(s); for (const c of [0, 1]) { const cut = s.own.filter((o, i) => o === c && was[i] && !now[i]).length; if (cut) ev.push({ k: "coupee", o: c, n: cut }); }
    const t = totals(s), done = s.round >= s.rounds || Math.max(...t) >= 0.7 * sum(s.own.map((_, i) => worth(s, i))); if (!done) { s.round++; return { state: s, events: ev, outcome: null }; }
    return { state: s, events: ev, outcome: bilan(s, t, { reason: "carte", marge: 9 }) };
  },
  view(s, i) {
    const c = i === null ? null : s.col[i]!;
    return { ...vue(s, i, c === null ? [] : open(s, c), totals(s)), push: s.push.map((p) => (s.variant === "brouillard" && c !== null ? ([0, 1].map((k) => (k === c ? p[k as 0 | 1] : 0)) as [number, number]) : ([...p] as [number, number]))), need: s.need, city: [...s.city], cityWorth: s.r.city, capital: [...s.capital], linked: reliees(s) };
  },
};
