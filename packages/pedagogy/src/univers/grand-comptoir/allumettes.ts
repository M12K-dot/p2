/**
 * Le Jeu des allumettes. Deux joueurs, deux rangées identiques, et trois coups d'avance à calculer.
 *
 * À son tour, on retire une, deux ou trois allumettes ; qui prend la dernière allume la lanterne. On joue sur
 * deux tables à la fois : pendant que l'autre réfléchit à l'une, on joue à l'autre, donc personne n'attend et
 * les deux joueurs commencent chacun une fois. Une réponse ratée ne retire rien : la main passe. Une rangée
 * vide est remplacée par une neuve, la même aux deux tables. Le plus de lanternes l'emporte.
 */
import { Rng } from "../../rng";
import { RuleError, type Ev } from "../moteur";
import { bilan, entier, jeu, z, type Socle } from "./commun";

const Rules = z.object({ rounds: z.int().min(6).max(20).default(12), shortRounds: z.int().min(5).max(14).default(8), petite: z.int().min(5).max(12).default(7), grande: z.int().min(6).max(21).default(11), maison: z.number().min(0.2).max(1).default(0.7) });
type R = z.infer<typeof Rules>;
type Table = { rangs: number[]; /** Place, dans la paire, de qui doit jouer. */ main: 0 | 1; mise: number[] };
/** `b` null : la maison tient l'autre côté, quand le nombre de joueurs est impair. */
type Paire = { a: number; b: number | null; tables: [Table, Table]; graine: number; lanternes: [number, number]; prises: [number, number] };
type S = Socle & { r: R; paires: Paire[]; suite: number[] };
export type AllumettesChoice = { rang: number; prend: number };
export type AllumettesView = { round: number; rounds: number; face: number | null; /** La table où c'est à moi, puis celle de l'autre. */ mienne: { rangs: number[]; mise: number[] } | null; autre: { rangs: number[]; mise: number[] } | null; lanternes: [number, number]; joueurs: { lanternes: number; face: number | null }[] };
/** Les rangées neuves : la même suite pour les deux tables d'une paire. */
function neuve(s: Pick<S, "r" | "variant">, graine: number, k: number): number[] {
  const r = new Rng(graine + 7919 * k); if (s.variant !== "trois-rangees") return [r.int(s.r.petite, s.r.grande)];
  const t = [r.int(1, 3), r.int(2, 4), r.int(3, 5)]; return t[0]! ^ t[1]! ^ t[2]! ? t : [t[0]!, t[1]!, t[2]! === 5 ? 4 : t[2]! + 1];
}
/** Le meilleur retrait, s'il en existe un : laisser une position dont personne ne se sort. */
export function meilleur(rangs: readonly number[]): AllumettesChoice | null {
  const x = rangs.reduce((a, n) => a ^ n % 4, 0);
  for (const [rang, n] of rangs.entries()) for (let prend = 1; prend <= Math.min(3, n); prend++) if ((x ^ n % 4 ^ (n - prend) % 4) === 0) return { rang, prend };
  return null;
}
const ouJe = (s: S, i: number) => { const p = s.paires.find((q) => q.a === i || q.b === i)!, moi = (p.a === i ? 0 : 1) as 0 | 1, k = p.tables[0].main === moi ? 0 : 1; return { p, moi, k }; };
function retire(s: S, p: Paire, k: 0 | 1, moi: 0 | 1, c: AllumettesChoice, seat: number | undefined, num: number, ev: Ev[]) {
  const t = p.tables[k]; t.rangs[c.rang]! -= c.prend; p.prises[moi] += c.prend; ev.push({ k: "retire", ...(seat === undefined ? {} : { s: seat }), t: num, n: c.prend, o: moi });
  if (t.rangs.every((n) => n === 0)) { p.lanternes[moi]++; ev.push({ k: "lanterne", ...(seat === undefined ? {} : { s: seat }), t: num, n: p.lanternes[moi], o: moi }); }
}

export const allumettes = jeu<S, AllumettesChoice, AllumettesView, R>({
  rules: Rules, variants: ["une-rangee", "trois-rangees"], seats: { min: 2, max: 40, fill: 2 },
  setup(o, r, b) {
    const s = { ...b, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, r: o.rules, paires: [] as Paire[], suite: [] as number[] };
    for (let a = 0; a < o.seats.length; a += 2) { const graine = r.int(1, 1e6), n = neuve(s, graine, 0), t = (main: 0 | 1): Table => ({ rangs: [...n], main, mise: [...n] }); s.paires.push({ a, b: a + 1 < o.seats.length ? a + 1 : null, tables: [t(0), t(1)], graine, lanternes: [0, 0], prises: [0, 0] }); s.suite.push(0, 0); }
    return s;
  },
  check(s, i, raw) { const { p, k } = ouJe(s, i), t = p.tables[k as 0 | 1], rang = entier(raw, "rang", 0, t.rangs.length - 1), prend = entier(raw, "prend", 1, 3); if (prend > t.rangs[rang]!) throw new RuleError("pas-assez-d-allumettes"); return { rang, prend }; },
  demand: (s) => ({ topic: null, difficulty: s.base }),
  bot(s, i, r) { const { p, k } = ouJe(s, i), t = p.tables[k as 0 | 1], good = meilleur(t.rangs); if (good && r.next() < 0.6) return good; const rang = r.pick(t.rangs.flatMap((n, j) => (n ? [j] : []))); return { rang, prend: r.int(1, Math.min(3, t.rangs[rang]!)) }; },
  joue(s, coups, r, ev) {
    for (const c of coups) if (!c.ok) ev.push({ k: "main-tremble", s: c.s, t: ouJe(s, c.s).k });
    for (const c of coups) if (c.ok) { const { p, moi, k } = ouJe(s, c.s); retire(s, p, k as 0 | 1, moi, c.c, c.s, k, ev); }
    s.paires.forEach((p, q) => {
      if (p.b === null) { const k = (p.tables[0].main === 1 ? 0 : 1) as 0 | 1, t = p.tables[k]; if (r.next() < s.r.maison) retire(s, p, k, 1, meilleur(t.rangs) ?? { rang: t.rangs.findIndex((n) => n > 0), prend: 1 }, undefined, k, ev); }
      p.tables.forEach((t, k) => { if (t.rangs.every((n) => n === 0)) { const n = neuve(s, p.graine, ++s.suite[q * 2 + k]!); t.rangs = [...n]; t.mise = [...n]; } t.main = (1 - t.main) as 0 | 1; });
    });
  },
  bilan(s) {
    const score = (i: number) => { const { p, moi } = ouJe(s, i); return s.bien[i] ? p.lanternes[moi] * 10 + Math.min(9, Math.floor(p.prises[moi] / 4)) : 0; };
    return bilan(s, { reason: "lanternes", scores: s.bien.map((_, i) => score(i)), won: (i) => { const { p, moi } = ouJe(s, i), l = p.lanternes, x = p.prises; return l[moi] > l[1 - moi]! || (l[moi] === l[1 - moi]! && x[moi] > x[1 - moi]!); }, exploit: (i) => { const { p, moi } = ouJe(s, i); return p.lanternes[moi] - p.lanternes[1 - moi]! >= 2; } });
  },
  view(s, i) {
    const m = i === null ? null : ouJe(s, i), side = (t: Table) => ({ rangs: [...t.rangs], mise: [...t.mise] }), l = m?.p.lanternes;
    return { round: s.round, rounds: s.rounds, face: m ? (m.moi === 0 ? m.p.b : m.p.a) : null, mienne: m ? side(m.p.tables[m.k as 0 | 1]) : null, autre: m ? side(m.p.tables[(1 - m.k) as 0 | 1]) : null, lanternes: m && l ? [l[m.moi], l[1 - m.moi]!] : [0, 0], joueurs: s.bien.map((_, k) => { const x = ouJe(s, k); return { lanternes: x.p.lanternes[x.moi], face: x.moi === 0 ? x.p.b : x.p.a }; }) };
  },
});
