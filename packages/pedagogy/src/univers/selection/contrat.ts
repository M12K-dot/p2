/**
 * Contrat des Académies (économie). Quatre clubs autour d'une table, des recrues à signer, puis
 * les matchs avec ceux qu'on a pris.
 *
 * Les jetons sont ceux de la partie : ils ne s'achètent pas et ne sortent pas d'ici. À chaque
 * vente, deux recrues, chacune forte dans une matière. On mise sur l'une d'elles et on répond dans
 * sa matière : juste, l'offre part ; faux, elle ne part pas et les jetons restent. Seul qui gagne
 * paie. Ensuite, chaque match oppose deux clubs : on aligne une recrue, et elle n'entre sur le
 * terrain que si l'on répond juste.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../rng";
import { RuleError, asIndex, clone, drawTopics, field, hit, type Engine, type Ev, type Outcome, type Topic } from "../moteur";
import { between, rankBy, stars } from "./commun";

export const ContratRules = z.object({ sales: z.int().min(2).max(8).default(5), shortSales: z.int().min(2).max(6).default(3), games: z.int().min(3).max(9).default(6), shortGames: z.int().min(3).max(6).default(3), purse: z.int().min(6).max(99).default(24), young: z.int().min(1).max(6).default(3) });
type R = z.infer<typeof ContratRules>;
type Recruit = { id: number; force: number; topic: Topic };
type Club = { purse: number; team: (Recruit & { used: boolean })[]; points: number; right: number; best: number; spent: number; foe: number };
export type ContratState = { r: R; variant: string; base: Difficulty; phase: "vente" | "match"; round: number; sales: number; games: number; next: number; pool: Topic[]; /** Un étal par table de quatre. */ stalls: [Recruit, Recruit][]; clubs: Club[] };
export type ContratChoice = { lot: 0 | 1; mise: number } | { joue: number };
type RecruitView = { id: number; force: number | null; topic: string; subject: string; used?: boolean };
export type ContratView = {
  phase: "vente" | "match"; round: number; sales: number; games: number; me: number | null; table: number[]; lots: RecruitView[]; purse: number; team: RecruitView[]; foe: number | null; /** Ce que l'autre club peut aligner. */ theirs: RecruitView[]; clubs: { purse: number; points: number; size: number; power: number }[];
};
const tableOf = (s: ContratState, i: number) => { const a = i - (i % 4); return [a, a + 1, a + 2, a + 3].filter((k) => k < s.clubs.length); };
/** Tour de rencontres à quatre : chacun voit les trois autres, puis on recommence. */
const TURNS = [[1, 0, 3, 2], [2, 3, 0, 1], [3, 2, 1, 0]] as const;
const foeOf = (s: ContratState, i: number, g: number) => { const k = i - (i % 4) + TURNS[(g - 1) % 3]![i % 4]!; return k < s.clubs.length ? k : i > 0 ? 0 : s.clubs.length - 1; };
function stock(s: ContratState, r: Rng): void { s.stalls = Array.from({ length: Math.ceil(s.clubs.length / 4) }, () => { const t = r.shuffle(s.pool), a = r.int(4, 6), one = (force: number, topic: Topic): Recruit => ({ id: s.next++, force, topic }); return r.shuffle([one(a, t[0]!), one(r.int(a + 1, 9), t[1] ?? t[0]!)]) as [Recruit, Recruit]; }); }
const rest = (c: Club) => { if (c.team.every((x) => x.used)) for (const x of c.team) x.used = false; };
const max = (c: Club) => c.purse;

export const contrat: Engine<ContratState, ContratChoice, ContratView, R> = {
  rules: ContratRules, variants: ["classique", "sans-force"], seats: { min: 2, max: 40, fill: 4 }, teams: 0,
  room: (n) => Math.max(4, Math.ceil(n / 4) * 4),
  setup(o) {
    const r = new Rng(o.seed), pool = drawTopics(o.topics, Math.min(12, Math.max(3, o.topics.length)), r), s: ContratState = { r: o.rules, variant: o.variant, base: o.difficulty, phase: "vente", round: 1, sales: o.short ? o.rules.shortSales : o.rules.sales, games: o.short ? o.rules.shortGames : o.rules.games, next: 1, pool, stalls: [], clubs: [] };
    s.clubs = o.seats.map(() => { const t = r.shuffle(pool); return { purse: o.rules.purse, team: [0, 1].map((k) => ({ id: s.next++, force: o.rules.young, topic: t[k] ?? t[0]!, used: false })), points: 0, right: 0, best: 0, spent: 0, foe: 0 }; });
    stock(s, r); return s;
  },
  clock: (s) => ({ round: (s.phase === "vente" ? 0 : s.sales) + s.round, rounds: s.sales + s.games }),
  active: () => true,
  check(s, i, raw) {
    const c = s.clubs[i]!;
    if (s.phase === "vente") { const lot = between(raw, "lot", 0, 1) as 0 | 1, mise = between(raw, "mise", 0, 999); if (mise > max(c)) throw new RuleError("trop-cher"); return { lot, mise }; }
    if (field(raw, "lot") !== undefined) throw new RuleError("invalide"); const k = asIndex(field(raw, "joue"), c.team.length); if (c.team[k]!.used) throw new RuleError("deja-aligne"); return { joue: k };
  },
  demand: (s, i, c) => ({ topic: ("lot" in c ? s.stalls[Math.floor(i / 4)]![c.lot].topic : s.clubs[i]!.team[c.joue]!.topic).id, difficulty: s.base }),
  bot(s, i, r) {
    const c = s.clubs[i]!;
    if (s.phase === "vente") { const lots = s.stalls[Math.floor(i / 4)]!, lot = (r.next() < 0.65 ? (lots[0].force > lots[1].force ? 0 : 1) : r.int(0, 1)) as 0 | 1, left = s.sales - s.round + 1, fair = Math.round((c.purse / left) * (0.55 + r.next() * 0.9) * (lots[lot].force / 6)); return { lot, mise: Math.min(c.purse, Math.max(1, fair)) * (c.purse > 0 ? 1 : 0) }; }
    const ok = c.team.map((_, k) => k).filter((k) => !c.team[k]!.used); return { joue: r.next() < 0.6 ? ok.sort((a, b) => c.team[b]!.force - c.team[a]!.force)[0]! : r.pick(ok) };
  },
  /** Chacun joue pour lui seul. */ camp: () => null,
  resolve(prev, moves, r) {
    const s = clone(prev), ev: Ev[] = [], by = new Map(moves.map((m) => [m.seat, m])), ok = (i: number) => { const m = by.get(i); return !!m?.choice && hit(m); };
    for (const m of moves) if (m.choice && hit(m)) s.clubs[m.seat]!.right++;
    if (s.phase === "vente") {
      s.stalls.forEach((lots, t) => lots.forEach((lot, k) => {
        const bids = tableOf(s, t * 4).flatMap((i) => { const c = by.get(i)?.choice; return c && "lot" in c && c.lot === k && c.mise > 0 && ok(i) ? [{ i, mise: c.mise }] : []; }).sort((a, b) => b.mise - a.mise || (by.get(b.i)!.strength - by.get(a.i)!.strength) || a.i - b.i);
        for (const b of bids) ev.push({ k: "offre", s: b.i, n: b.mise, t: k });
        for (const i of tableOf(s, t * 4)) { const c = by.get(i)?.choice; if (c && "lot" in c && c.lot === k && !ok(i)) ev.push({ k: "offre-ratee", s: i, t: k }); }
        const win = bids[0]; if (!win) { ev.push({ k: "invendue", t: k, n: lot.force }); return; }
        const c = s.clubs[win.i]!; c.purse -= win.mise; c.spent += win.mise; c.team.push({ ...lot, used: false }); c.best = Math.max(c.best, lot.force); ev.push({ k: "signe", s: win.i, n: lot.force, t: k, x: lot.topic.subject });
      }));
      if (s.round < s.sales) { s.round++; stock(s, r); } else { s.phase = "match"; s.round = 1; s.stalls = []; s.clubs.forEach((c, i) => { c.foe = foeOf(s, i, 1); }); ev.push({ k: "saison", n: s.games }); }
      return { state: s, events: ev, outcome: null };
    }
    const line = prev.clubs.map((c, i) => { const x = by.get(i)?.choice, k = x && "joue" in x ? x.joue : Math.max(0, c.team.findIndex((y) => !y.used)), m = c.team[k]!; return { k, m, power: ok(i) ? m.force : 0 }; });
    line.forEach((l, i) => { if (ok(i)) s.clubs[i]!.team[l.k]!.used = true; ev.push({ k: ok(i) ? "aligne" : "flotte", s: i, o: prev.clubs[i]!.foe, n: l.m.force, x: l.m.topic.subject }); });
    prev.clubs.forEach((c, i) => { const f = c.foe, a = line[i]!.power, b = line[f]!.power, C = s.clubs[i]!; if (a > b) { C.points += 3; ev.push({ k: "bat", s: i, o: f }); } else if (a === b && a > 0) { C.points++; if (i < f || prev.clubs[f]!.foe !== i) ev.push({ k: "nul", s: i, o: f }); } });
    s.clubs.forEach(rest);
    if (s.round >= s.games) return { state: s, events: ev, outcome: end(s) };
    s.round++; s.clubs.forEach((c, i) => { c.foe = foeOf(s, i, s.round); });
    return { state: s, events: ev, outcome: null };
  },
  view(s, seat) {
    const c = seat === null ? null : s.clubs[seat]!, hide = s.variant === "sans-force" && s.phase === "vente", one = (x: Recruit & { used?: boolean }, blind = false): RecruitView => ({ id: x.id, force: blind ? null : x.force, topic: x.topic.label, subject: x.topic.subject, ...(x.used === undefined ? {} : { used: x.used }) });
    return { phase: s.phase, round: s.round, sales: s.sales, games: s.games, me: seat, table: tableOf(s, seat ?? 0), lots: s.phase === "vente" ? s.stalls[Math.floor((seat ?? 0) / 4)]!.map((x) => one(x, hide)) : [], purse: c?.purse ?? 0, team: c ? c.team.map((x) => one(x)) : [], foe: c && s.phase === "match" ? c.foe : null, theirs: c && s.phase === "match" ? s.clubs[c.foe]!.team.filter((x) => !x.used).map((x) => one(x)) : [], clubs: s.clubs.map((x) => ({ purse: x.purse, points: x.points, size: x.team.length, power: x.team.reduce((n, y) => n + y.force, 0) })) };
  },
};

function end(s: ContratState): Outcome {
  // chaque table a son champion ; à égalité de points, l'effectif le plus fort pour le moins de jetons
  const key = (i: number) => { const c = s.clubs[i]!; return [c.right > 0 ? 1 : 0, c.points, c.team.reduce((n, x) => n + x.force, 0), c.purse, c.right]; }, place = s.clubs.map((_, i) => { const t = tableOf(s, i); return rankBy(t.map(key))[t.indexOf(i)]!; }), won = (i: number) => place[i] === 1 && s.clubs[i]!.right > 0;
  return { won: s.clubs.some((_, i) => won(i)), reason: "contrats-finis", results: s.clubs.map((c, i) => ({ seat: i, won: won(i), rank: place[i]!, score: c.points * 5 + c.right * 2, stars: stars(won(i), c.points >= s.games * 2, c.right >= (s.sales + s.games) * 0.75) })) };
}
