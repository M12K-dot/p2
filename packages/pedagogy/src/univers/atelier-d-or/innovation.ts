/**
 * L'Innovation. Au mur, une ébauche par personne : quatre affirmations, dont deux ne tiennent pas. On améliore
 * l'œuvre d'un AUTRE, et on le cite : on garde en exemple une de ses pièces justes, et on remplace une pièce fêlée.
 * L'amélioration tient : celui qui innove gagne, et celui qu'il cite aussi. Mal citer, ou abîmer une pièce juste, ne
 * change rien. Une pièce réparée devient citable à son tour.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, field, hit, type Engine, type Ev } from "../moteur";
import { faitsNotion, lit, mains, options, podium, stockDe, vise, type Main } from "./etabli";
import type { Stock } from "./matiere";

export const InnovationRules = z.object({ rounds: z.int().min(3).max(10).default(6), shortRounds: z.int().min(3).max(8).default(4), better: z.int().min(1).max(20).default(5), cited: z.int().min(0).max(20).default(2) });
type R = z.infer<typeof InnovationRules>;
type Cellule = { f: number; opts: string[]; good: number; cur: number; by: number; mieux: boolean };
export type InnovationState = { r: R; variant: string; base: Difficulty; stock: Stock; mur: { n: number; /** Qui l'a commencée. Ne sort jamais du serveur. */ a: number; cellules: Cellule[] }[]; round: number; rounds: number; seats: (Main & { points: number; innove: number; cite: number })[]; over: boolean };
export type InnovationChoice = { oeuvre: number; cite: number; change: number; rep: number };
export type InnovationView = { round: number; rounds: number; mur: { notion: string; subject: string; mienne: boolean; or: boolean; cellules: { ask: string; left: string; right: string; opts: string[]; /** Cette pièce est de moi ; un autre l'a améliorée. */ moi: boolean; mieux: boolean; ok: boolean | null }[] }[]; points: number[]; innove: number; cite: number };
const ok = (c: Cellule) => c.cur === c.good;
const ouvert = (s: InnovationState, i: number, k: number) => s.mur[k]!.a !== i && s.mur[k]!.cellules.some((c) => !ok(c)) && s.mur[k]!.cellules.some((c) => ok(c) && c.by !== i);

export const innovation: Engine<InnovationState, InnovationChoice, InnovationView, R> = {
  rules: InnovationRules, variants: ["classique", "citations-d-or"], seats: { min: 3, max: 12, fill: 4 }, teams: 0,
  stock: (o) => ({ notions: Math.min(8, Math.max(4, o.seats)), faits: 4, methodes: 0 }),
  setup(o) {
    const r = new Rng(o.seed), stock = stockDe(o), seats = mains(o), order = r.shuffle(stock.notions.map((_, i) => i));
    const mur = r.shuffle(seats.map((_, i) => { const n = order[i % order.length]!, f = faitsNotion(stock, n), ids = r.shuffle(f); return { n, a: i, cellules: Array.from({ length: 4 }, (_, k): Cellule => { const x = ids[(k + 4 * Math.floor(i / order.length)) % ids.length]!, op = options(stock.faits[x]!, r), bad = k < 2; return { f: x, ...op, cur: bad ? (op.good + r.int(1, op.opts.length - 1)) % op.opts.length : op.good, by: i, mieux: false }; }) }; })).map((w) => ({ ...w, cellules: r.shuffle(w.cellules) }));
    return { r: o.rules, variant: o.variant, base: o.difficulty, stock, mur, round: 1, rounds: o.short ? o.rules.shortRounds : o.rules.rounds, seats: seats.map((m) => ({ ...m, points: 0, innove: 0, cite: 0 })), over: false };
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  active: (s, i) => s.mur.some((_, k) => ouvert(s, i, k)),
  check(s, i, raw) {
    const oeuvre = asIndex(field(raw, "oeuvre"), s.mur.length); const w = s.mur[oeuvre]!; if (w.a === i) throw new RuleError("ton-oeuvre"); const cite = asIndex(field(raw, "cite"), w.cellules.length), change = asIndex(field(raw, "change"), w.cellules.length), rep = asIndex(field(raw, "rep"), w.cellules[change]!.opts.length);
    if (cite === change) throw new RuleError("cite-et-change"); if (w.cellules[cite]!.by === i) throw new RuleError("cite-toi-meme"); if (w.cellules[change]!.cur === rep) throw new RuleError("rien-ne-change");
    return { oeuvre, cite, change, rep };
  },
  demand: (s, _i, c) => ({ topic: s.stock.notions[s.mur[c.oeuvre]!.n]!.topic, difficulty: s.base }),
  bot(s, i, r) {
    const me = s.seats[i]!, open = s.mur.map((_, k) => k).filter((k) => ouvert(s, i, k)), oeuvre = r.pick(open), w = s.mur[oeuvre]!, cell = w.cellules.map((_, k) => k), others = cell.filter((k) => w.cellules[k]!.by !== i), good = others.filter((k) => ok(w.cellules[k]!)), bad = cell.filter((k) => !ok(w.cellules[k]!));
    const cite = lit(me, r) ? r.pick(good) : r.pick(others), pool = (lit(me, r) ? bad : cell).filter((k) => k !== cite), change = r.pick(pool.length ? pool : cell.filter((k) => k !== cite)), x = w.cellules[change]!; let rep = vise(x.good, x.opts.length, me, r); if (rep === x.cur) rep = (rep + 1) % x.opts.length;
    return { oeuvre, cite, change, rep };
  },
  camp: () => null,
  resolve(prev, moves) {
    const s = clone(prev), ev: Ev[] = [];
    for (const m of moves) {
      const me = s.seats[m.seat]!, c = m.choice; if (!c) continue; if (!hit(m)) { ev.push({ k: "idee-perdue", s: m.seat, to: [m.seat] }); continue; }
      // on juge sur le mur tel qu'il était : deux élèves peuvent trouver la même idée au même moment
      const old = prev.mur[c.oeuvre]!.cellules, q = old[c.cite]!, x = old[c.change]!;
      if (!ok(q)) { ev.push({ k: "citation-refusee", s: m.seat, to: [m.seat] }); continue; } if (ok(x) || c.rep !== x.good) { ev.push({ k: "pas-mieux", s: m.seat, x: ok(x) ? "juste" : "faux", to: [m.seat] }); continue; }
      me.points += s.r.better; me.innove++; const now = s.mur[c.oeuvre]!.cellules[c.change]!; if (!ok(now)) { now.cur = now.good; now.by = m.seat; now.mieux = true; }
      const author = s.seats[q.by]!; author.points += s.r.cited * (s.variant === "citations-d-or" ? 2 : 1); author.cite++;
      ev.push({ k: "innove", s: m.seat, t: c.oeuvre, n: c.change }, { k: "cite", s: m.seat, t: c.oeuvre, n: c.cite }, { k: "on-te-cite", s: q.by, to: [q.by] }); if (s.mur[c.oeuvre]!.cellules.every(ok)) ev.push({ k: "oeuvre-d-or", t: c.oeuvre });
    }
    const open = s.seats.some((_, i) => s.mur.some((_, k) => ouvert(s, i, k)));
    if (s.round < s.rounds && open) { s.round++; return { state: s, events: ev, outcome: null }; }
    s.over = true; return { state: s, events: ev, outcome: podium(s.seats.map((x) => x.points), "idees-reprises", "aucune-idee", (i, k) => 1 + Number(s.seats[i]!.cite > 0) + Number(k === 1)) };
  },
  view(s, seat) {
    const me = seat === null ? null : s.seats[seat]!;
    return { round: s.round, rounds: s.rounds, points: s.seats.map((x) => x.points), innove: me?.innove ?? 0, cite: me?.cite ?? 0, mur: s.mur.map((w) => ({ notion: s.stock.notions[w.n]!.label, subject: s.stock.notions[w.n]!.subject, mienne: w.a === seat, or: w.cellules.every(ok), cellules: w.cellules.map((c) => { const f = s.stock.faits[c.f]!; return { ask: f.ask, left: f.left, right: c.opts[c.cur]!, opts: [...c.opts], moi: c.by === seat, mieux: c.mieux, ok: s.over || c.mieux ? ok(c) : null }; }) })) };
  },
};
