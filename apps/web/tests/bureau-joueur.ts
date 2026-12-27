/** Un détective qui joue avec ce que sa vue lui montre, et rien d'autre : ce que ferait une personne devant l'écran. */
import { ombres } from "@p2/pedagogy";
import { left, possible, walk, ASKS } from "../../../packages/pedagogy/src/univers/bureau-des-ombres/affaire";

type View = { mode: string; variant: string; me: number | null; world: unknown; seats: { i: number }[] };
export const PLAYERS: Record<string, (v: View) => unknown> = {
  "la-liste-des-suspects": (v) => {
    const w = v.world as ombres.ListeView, ok = left(w.clues, w.suspects), strike = w.suspects.map((_, i) => i).filter((i) => !ok.includes(i));
    if (ok.length === 1 || w.last) return { close: true, strike: w.suspects.map((_, i) => i).filter((i) => i !== ok[0]) };
    const open = w.pistes.map((p, i) => ({ i, n: p.seen })).filter((p) => p.n < 2).sort((a, b) => a.n - b.n)[0]!.i;
    return { open, strike };
  },
  "le-criminel-cache": (v) => {
    const w = v.world as ombres.CriminelView, me = v.me!;
    if (w.phase === "enquete") { const piste = w.round % 5; return w.mine === "criminel" ? { piste, v: (w.truth![piste]! + 1) % 3 } : { piste }; }
    const clash = (by: number) => w.cards.filter((c) => c.by === by).reduce((n, c) => n + w.cards.filter((d) => d.by !== by && d.t === c.t && d.v !== c.v).length + (c.checked === false ? 9 : 0), 0), best = v.seats.map((s) => s.i).filter((i) => i !== me).sort((a, b) => clash(b) - clash(a))[0]!;
    return clash(best) ? { vote: best } : { pass: true };
  },
  "le-tribunal": (v) => {
    const w = v.world as ombres.TribunalView, side = w.mine === "accusation" ? 1 : -1, free = w.pieces.map((p, i) => ({ ...p, i })).filter((p) => p.by === null), sealed = free.filter((p) => p.w === null);
    if (w.phase === "verdict") return { verdict: w.pieces.reduce((n, p) => n + (p.w ?? 0), 0) > 0 ? 1 : 0 };
    if (w.mine === "jury") return { act: "examiner", on: (sealed[0] ?? free[0] ?? { i: 0 }).i };
    const good = free.filter((p) => p.w !== null && p.w * side > 0)[0];
    return good ? { act: "plaider", on: good.i } : sealed.length ? { act: "etudier", on: sealed[0]!.i } : { act: "plaider", on: free[0]!.i };
  },
  "le-temoin-mystere": (v) => {
    const w = v.world as ombres.TemoinView, poss = w.dims.map((d) => possible(w.heard, d, w.nervous ? 1 : 0));
    if (w.last || poss.every((p) => p.length === 1)) return { say: w.dims.map((d, k) => (possible(w.heard, d)[0] ?? poss[k]![0] ?? 0)) };
    const ask = w.asks.map((a) => { const d = ASKS[a.q]!, p = poss[w.dims.indexOf(d.d)]!, y = p.filter((x) => d.yes.includes(x)).length; return { q: a.q, s: Math.min(y, p.length - y) - (w.heard.some((h) => h.q === a.q) ? 0.5 : 0) }; }).sort((a, b) => b.s - a.s)[0]!.q;
    return { ask };
  },
  "l-alibi-parfait": (v) => {
    const w = v.world as ombres.AlibiView, real = (l: { at: number; time: number }) => l.time - (w.clock?.at === l.at ? w.clock.late : 0);
    for (const [i, p] of w.people.entries()) for (const leg of [0, 1]) { const a = p.lines[leg], b = p.lines[leg + 1]; if (a && b && real(b) - real(a) < walk(a.at, b.at)) return { accuse: i, leg }; }
    const hole = w.people.flatMap((p, i) => p.lines.map((l, k) => ({ i, k, l, n: p.lines.filter(Boolean).length }))).filter((x) => !x.l).sort((a, b) => b.n - a.n || a.i - b.i)[0];
    return w.last || !hole ? { accuse: hole?.i ?? 0, leg: 0 } : { open: hole.i, line: hole.k };
  },
  "la-guerre-des-detectives": (v) => {
    const w = v.world as ombres.GuerreView, mine = w.sides[w.mine!]!, ok = left(w.clues, w.suspects).filter((i) => !mine.wrong.includes(i));
    if (ok.length === 1 && mine.warrants) return { arrest: ok[0] };
    const p = w.pistes.map((x, i) => ({ i, n: x.seen })).filter((x) => x.n < 2).sort((a, b) => a.n - b.n)[0];
    return p ? { piste: p.i } : { tap: true };
  },
};
