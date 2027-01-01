/**
 * Le Jeu sans hasard. Douze cases, des graines, deux joueurs, et rien de caché.
 *
 * Un jeu de semailles, de la famille du songo et de l'awalé. On sème une case de son côté, une graine par
 * case ; finir en face sur une case qui en compte alors deux ou trois les prend. Chaque case a sa matière :
 * il faut réussir la question pour semer. On joue chacun son tour, et l'on ne peut pas affamer l'autre.
 */
import { RuleError, drawTopics, sum, type Topic } from "../moteur";
import { bilan, mode, nombre, range, sujet, tables, z, type Base, type Sujet } from "./commun";
import { CASES, cote, jouables, semer } from "./listes";

const Rules = z.object({ rounds: z.int().min(4).max(60).default(28), shortRounds: z.int().min(4).max(40).default(18), graines: z.int().min(2).max(6).default(4), shortGraines: z.int().min(2).max(5).default(3) });
type R = z.infer<typeof Rules>;
type Plateau = { j: [number, number | null]; plat: number[]; pris: [number, number]; fini: boolean; dernier: { de: number; n: number; prises: number[] } | null };
export type HasardState = Base & { r: R; topics: Topic[]; tables: Plateau[] };
export type HasardChoice = { trou: number };
export type HasardView = { plat: number[]; pris: [number, number]; mine: 0 | 1; aMoi: boolean; jouables: number[]; sujets: Sujet[]; dernier: Plateau["dernier"]; moi: number; lui: number | null; tables: { a: number; b: number | null; pris: [number, number] }[]; fini: boolean };
const trait = (s: HasardState) => ((s.round - 1) % 2) as 0 | 1;
const ma = (s: HasardState, i: number) => { const t = s.tables.find((x) => x.j.includes(i))!; return { t, c: (t.j[0] === i ? 0 : 1) as 0 | 1 }; };
const clore = (t: Plateau) => { t.plat.forEach((n, k) => { t.pris[cote(k)]! += n; }); t.plat = t.plat.map(() => 0); t.fini = true; };

export const hasard = mode<HasardState, HasardChoice, HasardView, R>({
  rules: Rules, variants: ["classique", "abondance"], seats: { min: 2, max: 40, fill: 2 }, teams: 2,
  setup(o, r, b) { const g = (o.short ? o.rules.shortGraines : o.rules.graines) + (o.variant === "abondance" ? 1 : 0); return { ...b, r: o.rules, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, topics: drawTopics(o.topics, CASES, r), tables: tables(o.seats).map((j) => ({ j, plat: range(2 * CASES).map(() => g), pris: [0, 0], fini: false, dernier: null })) }; },
  active: (s, i) => { const { t, c } = ma(s, i); return !t.fini && c === trait(s); },
  check(s, i, raw) { const trou = nombre(raw, "trou", 0, CASES - 1), { t, c } = ma(s, i); if (!t.plat[c * CASES + trou]) throw new RuleError("case-vide"); if (!jouables(t.plat, c).includes(c * CASES + trou)) throw new RuleError("nourrir"); return { trou }; },
  demand: (s, _i, c) => ({ topic: s.topics[c.trou]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const { t, c } = ma(s, i), moves = jouables(t.plat, c), fort = s.ia[i]!;
    // il regarde ce qu'il prend, puis ce que la meilleure réponse lui prendrait ; les moins forts voient moins bien
    const v = moves.map((m) => { const a = semer(t.plat, m), back = Math.max(0, ...jouables(a.plat, 1 - c).map((x) => semer(a.plat, x).pris)), next = Math.max(0, ...jouables(a.plat, c).map((x) => semer(a.plat, x).pris)); return { m, v: a.pris * 1.5 - back * fort + next * 0.3 * fort + r.next() * (0.5 + (1.05 - fort) * 6) }; }); return { trou: v.sort((a, b) => b.v - a.v)[0]!.m % CASES };
  },
  play(s, coups, _r, ev, last) {
    for (const { seat, c } of coups) {
      const { t, c: me } = ma(s, seat), de = me * CASES + c.trou, n = t.plat[de]!, a = semer(t.plat, de), eux = t.j.filter((x): x is number => x !== null);
      t.plat = a.plat; t.pris[me] += a.pris; t.dernier = { de, n, prises: a.prises }; ev.push({ k: "seme", s: seat, t: de, n, to: eux }); if (a.pris) ev.push({ k: "prend", s: seat, n: a.pris, x: a.prises.join(","), to: eux });
    }
    for (const t of s.tables) if (!t.fini) { const total = sum(t.plat) + t.pris[0] + t.pris[1]; if (t.pris.some((x) => x * 2 > total)) t.fini = true; else if (last) t.fini = true; else if (!jouables(t.plat, 1 - trait(s)).length) clore(t); if (t.fini) ev.push({ k: "plateau-fini", to: t.j.filter((x): x is number => x !== null) }); }
    if (!last && s.tables.some((t) => !t.fini)) return null;
    const pts = s.ia.map((_, i) => { const { t, c } = ma(s, i); return t.pris[c]; }), force = (i: number | null, t: Plateau, c: number) => t.pris[c]! + (i === null ? 0 : s.bien[i]! / 100);
    // autant de graines : le plus de questions réussies l'emporte
    const won = (i: number) => { const { t, c } = ma(s, i); return s.bien[i]! > 0 && force(i, t, c) > force(t.j[1 - c]!, t, 1 - c); };
    return bilan(s, { reason: !s.ia.some((_, i) => won(i)) ? "egalite" : "graines-comptees", won, scores: pts });
  },
  view(s, i) {
    const { t, c } = ma(s, i ?? s.tables[0]!.j[0]), aMoi = i !== null && !t.fini && !s.over && c === trait(s);
    return { plat: [...t.plat], pris: [...t.pris], mine: c, aMoi, jouables: aMoi ? jouables(t.plat, c).map((x) => x % CASES) : [], sujets: s.topics.map(sujet), dernier: t.dernier ? { ...t.dernier, prises: [...t.dernier.prises] } : null, moi: t.j[c]!, lui: t.j[1 - c] ?? null, tables: s.tables.map((x) => ({ a: x.j[0], b: x.j[1], pris: [...x.pris] })), fini: t.fini };
  },
});
