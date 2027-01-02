/**
 * Le Dossier incomplet (enquête). Un dossier relié, dont quatre pages ont été arrachées.
 *
 * Chaque page commence là où la précédente finit : même lieu, même heure, même objet. Sept
 * feuilles volantes traînent sur le bureau ; quatre sont les bonnes, trois sont des faux où un
 * seul détail cloche. Une bonne réponse permet de GLISSER une feuille à une place : elle tient, ou
 * l'archiviste dit quel détail casse la suite.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clamp, clone, drawTopics, field, hit, ranked, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { PLACES, THINGS } from "./affaire";

export const DossierRules = z.object({
  rounds: z.int().min(4).max(16).default(9), shortRounds: z.int().min(3).max(12).default(7), pages: z.int().min(6).max(12).default(9), shortPages: z.int().min(5).max(10).default(7), holes: z.int().min(2).max(5).default(4), shortHoles: z.int().min(2).max(4).default(3), decoys: z.int().min(1).max(5).default(3),
  page: z.int().min(0).max(40).default(8), early: z.int().min(0).max(20).default(6), solved: z.int().min(0).max(100).default(20),
});
type R = z.infer<typeof DossierRules>;
/** Un bord de page : lieu, heure (en minutes), objet. */
export type Edge = [number, number, number];
export type Page = { a: Edge; b: Edge };
type Desk = { put: (number | null)[]; tried: { slot: number; page: number; why: number }[]; done: number | null; right: number };
export type DossierState = { r: R; variant: string; base: Difficulty; round: number; rounds: number; pages: Page[]; holes: number[]; loose: Page[]; /** Pour chaque trou, la bonne feuille. */ key: number[]; burnt: { page: number; side: 0 | 1; k: number }[]; topics: Topic[]; desks: Desk[]; over: boolean };
export type DossierChoice = { slot: number; page: number };
export type BurntEdge = [number | null, number | null, number | null];
export type DossierView = {
  round: number; rounds: number; /** null : page arrachée. Un détail null est brûlé. */ pages: ({ a: BurntEdge; b: BurntEdge } | null)[]; holes: { at: number; topic: string; subject: string; put: number | null }[]; loose: { page: Page; used: boolean }[];
  tried: { slot: number; page: number; why: number }[]; closed: boolean; agents: { done: number; closed: boolean }[]; key: number[] | null;
};

export const dossier: Engine<DossierState, DossierChoice, DossierView, R> = {
  rules: DossierRules, variants: ["classique", "brule"], seats: { min: 1, max: 24, fill: 4 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.short ? o.rules.shortPages : o.rules.pages, other = (x: number, k: number) => r.pick(Array.from({ length: k }, (_, i) => i).filter((i) => i !== x)), edges: Edge[] = [[r.int(0, PLACES.length - 1), 16 * 60 + 5 * r.int(0, 11), r.int(0, THINGS.length - 1)]];
    for (let i = 0; i < n; i++) { const [p, t, x] = edges[i]!; edges.push([other(p, PLACES.length), t + 5 * r.int(2, 9), other(x, THINGS.length)]); }
    const pages = edges.slice(1).map((b, i): Page => ({ a: edges[i]!, b })), want = Math.min(o.short ? o.rules.shortHoles : o.rules.holes, n - 2);
    // la première et la dernière page restent : le dossier a toujours un début et une fin
    const holes = r.shuffle(Array.from({ length: n - 2 }, (_, i) => i + 1)).slice(0, want).sort((a, b) => a - b), fakes: Page[] = [];
    while (fakes.length < o.rules.decoys) {
      const src = clone(pages[holes[fakes.length % holes.length]!]!), side = r.pick(["a", "b"] as const), k = r.int(0, 2), e = src[side];
      e[k] = k === 1 ? e[1] + (side === "a" ? 1 : -1) * 5 * r.pick([-1, 1]) : other(e[k]!, k === 0 ? PLACES.length : THINGS.length);
      if (src.b[1] <= src.a[1] || [...pages, ...fakes].some((p) => JSON.stringify(p) === JSON.stringify(src))) continue;
      fakes.push(src);
    }
    const mix = r.shuffle([...holes.map((h) => ({ p: pages[h]!, h })), ...fakes.map((p) => ({ p, h: -1 }))]);
    // « brûlé » : un détail manque sur chaque page restante, jamais les deux faces d'une même suite
    const burnt = o.variant === "brule" ? pages.map((_, i) => i).filter((i) => !holes.includes(i)).map((page) => ({ page, side: r.int(0, 1) as 0 | 1, k: r.int(0, 2) })) : [];
    return { r: o.rules, variant: o.variant, base: o.difficulty, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, pages, holes, loose: mix.map((x) => x.p), key: holes.map((h) => mix.findIndex((x) => x.h === h)), burnt, topics: drawTopics(o.topics, holes.length, r), desks: o.seats.map(() => ({ put: holes.map(() => null), tried: [], done: null, right: 0 })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.desks[i]!.done === null,
  check(s, i, raw) {
    const slot = asIndex(field(raw, "slot"), s.holes.length), page = asIndex(field(raw, "page"), s.loose.length), me = s.desks[i]!;
    if (me.put[slot] !== null || me.put.includes(page)) throw new RuleError("place-prise");
    if (me.tried.some((t) => t.slot === slot && t.page === page)) throw new RuleError("deja-essayee");
    return { slot, page };
  },
  demand: (s, _i, c) => ({ topic: s.topics[c.slot]!.id, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.desks[i]!, slots = me.put.map((x, k) => (x === null ? k : -1)).filter((k) => k >= 0), slot = r.pick(slots), free = s.loose.map((_, k) => k).filter((k) => !me.put.includes(k) && !me.tried.some((t) => t.slot === slot && t.page === k));
    // il compare avec les pages voisines, et se laisse parfois tromper
    const at = s.holes[slot]!, near = (p: Page) => (s.holes.includes(at - 1) || s.pages[at - 1]!.b.every((x, k) => x === p.a[k])) && (s.holes.includes(at + 1) || s.pages[at + 1]!.a.every((x, k) => x === p.b[k])), good = free.filter((k) => near(s.loose[k]!));
    return { slot, page: r.next() < 0.72 && good.length ? r.pick(good) : r.pick(free) };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.desks[m.seat]!, c = m.choice, to = [m.seat]; if (!c) continue;
      if (!hit(m)) { ev.push({ k: "tiroir-ferme", s: m.seat, to }); continue; }
      me.right++;
      if (s.key[c.slot] === c.page) { me.put[c.slot] = c.page; ev.push({ k: "page-tient", s: m.seat, t: c.slot, n: c.page, to }); if (me.put.every((x) => x !== null)) { me.done = s.round; ev.push({ k: "dossier-complet", s: m.seat }); } continue; }
      const real = s.pages[s.holes[c.slot]!]!, bad = s.loose[c.page]!, why = [0, 1, 2].find((k) => real.a[k] !== bad.a[k] || real.b[k] !== bad.b[k])!;
      me.tried.push({ slot: c.slot, page: c.page, why }); ev.push({ k: "page-casse", s: m.seat, t: c.slot, n: why, o: c.page, to });
    }
    if (s.round >= s.rounds || s.desks.every((d) => d.done !== null)) { s.over = true; return { state: s, events: ev, outcome: end(s) }; }
    s.round++;
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const me = seat === null ? null : s.desks[seat]!, shown = s.pages.map((p, i) => { if (s.holes.includes(i)) return null; const c = clone(p) as { a: BurntEdge; b: BurntEdge }; for (const x of s.burnt) if (x.page === i && !s.over) c[x.side ? "b" : "a"][x.k] = null; return c; });
    return {
      round: s.round, rounds: s.rounds, pages: shown, holes: s.holes.map((at, i) => ({ at, topic: s.topics[i]!.label, subject: s.topics[i]!.subject, put: me?.put[i] ?? null })), loose: s.loose.map((page, i) => ({ page: clone(page), used: !!me?.put.includes(i) })), tried: clone(me?.tried ?? []),
      closed: me ? me.done !== null : false, agents: s.desks.map((d) => ({ done: d.put.filter((x) => x !== null).length, closed: d.done !== null })), key: s.over ? [...s.key] : null,
    };
  },
};
function end(s: DossierState): Outcome {
  const won = s.desks.map((d) => d.done !== null), pts = s.desks.map((d) => d.put.filter((x) => x !== null).length * s.r.page + (d.done !== null ? s.r.solved + (s.rounds - d.done) * s.r.early : 0)), ranks = ranked(pts);
  return { won: won.some(Boolean), reason: won.some(Boolean) ? "dossier-relie" : "dossier-troue", results: s.desks.map((d, i) => ({ seat: i, won: won[i]!, rank: ranks[i]!, score: pts[i]!, stars: (won[i] ? clamp(1 + Number(d.tried.length <= 2) + Number(d.tried.length === 0), 1, 3) : 0) as 0 | 1 | 2 | 3 })) };
}
