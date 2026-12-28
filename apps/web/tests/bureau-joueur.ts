/** Un détective qui joue avec ce que sa vue lui montre, et rien d'autre : ce que ferait une personne devant l'écran. */
import { ombres } from "@p2/pedagogy";
import { left, possible, walk, fits, ASKS } from "../../../packages/pedagogy/src/univers/bureau-des-ombres/affaire";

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
  "les-informations-confidentielles": (v) => {
    const w = v.world as ombres.ConfidentielView, out = (d: number, k: number) => [...w.mine, ...w.known].some((f) => f.d === d && f.v === k), open = (d: number) => w.options[d]!.map((_, k) => k).filter((k) => !out(d, k));
    if (w.phase === "solution") return { solve: w.options.map((_, d) => open(d)[0] ?? 0) };
    const share = w.options.map((_, d) => d).find((d) => w.mine.some((f) => f.d === d && !f.shared)); if (share !== undefined) return { share };
    const d = w.options.map((_, k) => k).sort((a, b) => open(b).length - open(a).length)[0]!; return { ask: v.seats.map((s) => s.i).filter((i) => i !== v.me)[w.round % (v.seats.length - 1)]!, d };
  },
  "le-faux-coupable": (v) => {
    const w = v.world as ombres.FauxView, bad = w.notes.findIndex((n) => n === false); if (w.bare) { const [step, kind] = Array.from({ length: 30 }, (_, i) => [i % 6, Math.floor(i / 6)] as const).find(([x, k]) => !w.tried.some((t) => t.step === x && t.kind === k))!; return { denounce: step, kind }; }
    if (bad < 0) return { examine: w.notes.findIndex((n) => n === null) };
    return { denounce: bad, kind: [0, 1, 2, 3, 4].find((k) => !w.tried.some((t) => t.step === bad && t.kind === k)) ?? 0 };
  },
  "le-dossier-incomplet": (v) => {
    const w = v.world as ombres.DossierView, slot = w.holes.findIndex((h) => h.put === null), at = w.holes[slot]!.at, before = w.pages[at - 1]?.b, after = w.pages[at + 1]?.a, joins = (a?: ombres.BurntEdge, b?: ombres.BurntEdge) => !a || !b || a.every((x, i) => x === null || b[i] === null || x === b[i]);
    const page = w.loose.findIndex((q, i) => !q.used && !w.tried.some((t) => t.slot === slot && t.page === i) && joins(before, q.page.a) && joins(q.page.b, after)); return { slot, page: Math.max(0, page) };
  },
  "la-course-aux-preuves": (v) => {
    const w = v.world as ombres.CourseView, mine = w.sides[w.mine!]!.held, worth = (i: number) => (w.spots[i]!.shut !== null && w.spots[i]!.shut !== w.mine ? -9 : (w.spots[i]!.stock ?? []).reduce((n, k) => n + 3 - Math.min(2, mine[k]!), 0));
    return { go: [w.at!, ...w.exits].sort((a, b) => worth(b) - worth(a))[0] };
  },
  "le-code-secret": (v) => {
    const w = v.world as ombres.CodeView, text = w.signs.fr.map((s) => (s === null ? " " : s.c ?? "?")).join(""), key = w.keys.findIndex((k) => !k.open);
    return w.last || !text.includes("?") || key < 0 ? { solve: text.replaceAll("?", "a") } : { key };
  },
  "l-infiltre": (v) => {
    const w = v.world as ombres.InfiltreView, ok = (t: ombres.Tip, c: number) => { const x = t.a ? c % w.size : Math.floor(c / w.size); return t.op === "avant" ? x < t.v : t.op === "apres" ? x >= t.v : x !== t.v; }, cells = Array.from({ length: w.size * w.size }, (_, c) => c), mates = v.seats.map((s) => s.i).filter((i) => i !== v.me);
    if (w.mine === "infiltre") return { lure: (w.secret!.den + 13) % cells.length === w.secret!.den ? 0 : (w.secret!.den + 13) % cells.length };
    if (w.phase === "enquete") return { consult: mates[w.round % mates.length] };
    // le suspect : la personne dont le silence rendrait les autres d'accord
    const guess = mates.map((m) => { const tips = w.tips.filter((t) => t.from !== m), fit = cells.map((c) => tips.filter((t) => ok(t, c)).length), top = Math.max(...fit); return { m, cell: fit.indexOf(top), s: top / Math.max(1, tips.length) }; }).sort((a, b) => b.s - a.s)[0]!;
    return { cell: guess.cell, face: guess.m };
  },
  // une personne qui doute partout sauf quand la phrase dit elle-même d'où elle vient : ici, la lecture se fait hors de l'écran
  "la-conference-de-presse": (v) => ({ mic: 0, sort: (v.world as ombres.PresseView).lines.map((x) => READ[x]!) }),
  "le-dernier-detective": (v) => {
    const w = v.world as ombres.DernierView, free = w.pistes.findIndex((p) => !p.seen); if (!w.me!.alive || w.me!.done) return { piste: 0 };
    const ok = w.suspects.map((_, i) => i).filter((i) => [...w.clues, ...w.shared].every((c) => fits(c, w.suspects[i]!))); return ok.length === 1 || free < 0 ? { accuse: ok[0] ?? 0 } : { piste: free };
  },
  "le-cas-impossible": (v) => {
    const w = v.world as ombres.ImpossibleView, shut = w.clues.findIndex((c) => !c.link); if (shut >= 0 && !w.last) return { open: shut };
    const n = w.who.length, perms = (k: number): number[][] => (k === 1 ? [[0]] : perms(k - 1).flatMap((p) => Array.from({ length: k }, (_, i) => [...p.slice(0, i), k - 1, ...p.slice(i)]))), all = perms(n), row = (g: number[][], [q, x]: readonly [number, number]) => (q === 0 ? x : g[q - 1]!.indexOf(x));
    const grids = w.options.reduce<number[][][]>((acc) => acc.flatMap((g) => all.map((p) => [...g, p])), [[]]), holds = (g: number[][], l: ombres.Link) => { const a = row(g, l.x), b = row(g, l.y); return l.k === "avec" ? a === b : l.k === "sans" ? a !== b : l.k === "ou" ? a === b || a === row(g, l.z) : g[1]![a]! < g[1]![b]!; };
    return { hand: true, memo: { k: "grille", v: grids.find((g) => w.clues.every((c) => !c.link || holds(g, c.link))) } };
  },
};
/** Ce qu'une lectrice attentive répond à chacune des 45 phrases. */
const READ = [0, 1, 2, 1, 0, 2, 0, 2, 1, 0, 1, 2, 2, 0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 2, 1, 1, 0, 2, 1, 2, 0, 2, 1, 0, 1, 2, 0, 1, 2, 0];
