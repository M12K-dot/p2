/**
 * Le Défi du maître du jeu. Cinq articles de loi, et quelqu'un pour en changer un à chaque manche.
 *
 * L'arbitre tourne. Il déplace un article d'un cran et dit combien de joueurs réussiront sous la nouvelle
 * loi : tomber juste lui rapporte. Puis les autres jouent. Les changements restent : la loi de la fin ne
 * ressemble plus à celle du début, et il faut la relire avant de choisir.
 */
import { RuleError, drawTopics, levelOf, type Topic } from "../moteur";
import { bilan, mode, nombre, oui, range, sujet, tiers, z, type Base, type Sujet } from "./commun";
import { ARTICLES, POSITIONS } from "./listes";

const Rules = z.object({ manches: z.int().min(1).max(12).default(7), shortManches: z.int().min(1).max(8).default(4), juste: z.int().min(0).max(20).default(6), presque: z.int().min(0).max(10).default(2) });
type R = z.infer<typeof Rules>;
export type MaitreState = Base & { r: R; topics: Topic[]; loi: number[]; dernier: number | null; annonce: number | null; pts: number[] };
export type MaitreChoice = { article: number; position: number; pari: number } | { t: number; dur: boolean };
export type MaitreView = { arbitrage: boolean; manche: number; manches: number; arbitre: number; suivant: number; loi: number[]; dernier: number | null; annonce: number | null; sujets: Sujet[]; pts: number[]; bas: number[]; /** Ce que rapporte une annonce juste, puis à un près. */ primes: [number, number] };
const manche = (s: MaitreState) => Math.floor((s.round - 1) / 2), arbitrage = (s: MaitreState) => s.round % 2 === 1;
// l'élève qui ouvre la partie arbitre à la deuxième manche : il a d'abord vu comment on fait
export const arbitre = (s: MaitreState, m = manche(s)) => { const n = s.pts.length; return (m - 1 + n) % n; };
const sujets = (s: MaitreState) => [0, 1, 2].map((k) => s.topics[k]!);
const bas = (s: MaitreState) => { const top = Math.max(...s.pts), low = Math.min(...s.pts); return top === low ? [] : s.pts.flatMap((p, i) => (p === low ? [i] : [])); };

/** Ce que vaut une réussite sous la loi en vigueur. */
export function vaut(loi: readonly number[], x: { t: number; dur: boolean; net: boolean; dernier: boolean; reussites: number; joueurs: number }): number {
  const [valeur, matiere, secours, indices, accord] = loi as [number, number, number, number, number];
  let p = [x.dur ? 3 : 2, x.dur ? 5 : 1, 3][valeur]!; if (matiere && x.t === matiere - 1) p += 2; if (secours === 1 && x.dernier) p *= 2; if (secours === 2 && x.dernier) p += 3;
  if (indices === 1 && !x.net) p = Math.ceil(p / 2); if (indices === 2 && x.net) p += 1; if (accord === 1 && x.reussites === x.joueurs) p += 3; if (accord === 2 && x.reussites === 1) p += 4; return p;
}
export const maitre = mode<MaitreState, MaitreChoice, MaitreView, R>({
  rules: Rules, variants: ["classique", "caprice"], seats: { min: 2, max: 24, fill: 4 },
  setup(o, r, b) { const loi = ARTICLES.map(() => 0); if (o.variant === "caprice") for (const a of r.shuffle(range(ARTICLES.length)).slice(0, 3)) loi[a] = r.int(1, POSITIONS - 1); return { ...b, r: o.rules, rounds: 2 * (o.short ? o.rules.shortManches : o.rules.manches), topics: drawTopics(o.topics, 3, r), loi, dernier: null, annonce: null, pts: o.seats.map(() => 0) }; },
  active: (s, i) => (arbitrage(s) ? arbitre(s) === i : arbitre(s) !== i),
  check(s, _i, raw) {
    if (!arbitrage(s)) return { t: nombre(raw, "t", 0, 2), dur: oui(raw, "dur") };
    const c = { article: nombre(raw, "article", 0, ARTICLES.length - 1), position: nombre(raw, "position", 0, POSITIONS - 1), pari: nombre(raw, "pari", 0, s.pts.length - 1) }; if (s.loi[c.article] === c.position) throw new RuleError("meme-loi"); return c;
  },
  demand: (s, _i, c) => ("t" in c ? { topic: sujets(s)[c.t]!.id, difficulty: levelOf(s.base + Number(c.dur)) } : { topic: null, difficulty: s.base }),
  bot(s, i, r) {
    if (!arbitrage(s)) return { t: s.loi[1] && r.next() < 0.75 ? s.loi[1]! - 1 : r.int(0, 2), dur: r.next() < (s.loi[0] === 1 ? 0.9 : s.loi[0] === 2 ? 0 : s.ia[i]! - 0.3) };
    const article = r.int(0, ARTICLES.length - 1); return { article, position: r.pick(range(POSITIONS).filter((p) => p !== s.loi[article])), pari: Math.round((s.pts.length - 1) * (0.5 + r.next() * 0.35)) };
  },
  play(s, coups, _r, ev, last) {
    if (arbitrage(s)) {
      s.dernier = null; s.annonce = null; const x = coups[0]; if (!x) { ev.push({ k: "loi-inchangee", s: arbitre(s) }); return null; }
      const c = x.c as Extract<MaitreChoice, { article: number }>; s.loi[c.article] = c.position; s.dernier = c.article; s.annonce = c.pari; ev.push({ k: "loi-changee", s: x.seat, t: c.article, n: c.position }, { k: "arbitre-annonce", s: x.seat, n: c.pari }); return null;
    }
    const low = bas(s), n = s.pts.length - 1, before = coups.length;
    for (const { seat, c, net } of coups) { const x = c as { t: number; dur: boolean }, p = vaut(s.loi, { ...x, net, dernier: low.includes(seat), reussites: before, joueurs: n }); s.pts[seat]! += p; ev.push({ k: "marque", s: seat, n: p }); }
    if (s.annonce !== null) { const gap = Math.abs(s.annonce - before), a = arbitre(s), p = gap === 0 ? s.r.juste : gap === 1 ? s.r.presque : 0; s.pts[a]! += p; ev.push({ k: gap ? (p ? "arbitre-presque" : "arbitre-rate") : "arbitre-juste", s: a, n: p, t: before }); }
    return last ? bilan(s, { reason: "loi-derniere", won: tiers(s.pts), scores: s.pts }) : null;
  },
  view: (s) => ({ arbitrage: arbitrage(s), manche: manche(s) + 1, manches: s.rounds / 2, arbitre: arbitre(s), suivant: arbitre(s, manche(s) + 1), loi: [...s.loi], dernier: s.dernier, annonce: arbitrage(s) ? null : s.annonce, sujets: sujets(s).map(sujet), pts: [...s.pts], bas: bas(s), primes: [s.r.juste, s.r.presque] }),
});
