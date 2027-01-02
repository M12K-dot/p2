import { Rng } from "../src/rng";
import { domaine, botScore, botSkill, holdBack, type Engine, type Move } from "../src/univers";
import { TOPICS } from "./univers-sim";
/**
 * Équilibre du Domaine : de vrais élèves et des guerriers, règle des ratés comprise. À la main :
 * npx tsx tests/domaine-equilibre.ts [mode]. Une ligne : élèves / places, puis victoires à 30, 50, 65, 80 et 95 % de réussite.
 */
export function partie(e: Engine, o: { seed: number; seats: number; people: number; skill: number; variant: string; short: boolean }) {
  const r = new Rng(o.seed * 7919 + 1), who = Array.from({ length: o.seats }, (_, i) => ({ student: i < o.people, real: i < o.people, team: e.teams ? i % 2 : 0, skill: i < o.people ? o.skill : botSkill(r) }));
  let s = e.setup({ seed: o.seed, seats: who.map((w) => ({ bot: !w.real, skill: w.skill, team: w.team })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: o.variant, short: o.short, week: o.seed });
  for (let turn = 1; turn < 200; turn++) {
    const moves: Move<unknown>[] = []; for (let i = 0; i < o.seats; i++) if (e.active(s, i)) { const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), score = d ? botScore(who[i]!.skill, d.difficulty, r) : 1; moves.push({ seat: i, choice: c, score, strength: score }); }
    const out = e.resolve(s, holdBack(e, s, moves, who).moves, r); s = out.state; if (out.outcome) return { outcome: out.outcome, turn, state: s };
  }
  throw new Error("partie sans fin");
}
if (process.argv[1]?.endsWith("domaine-equilibre.ts")) for (const [key, e] of Object.entries(domaine.DOMAINE_ENGINES)) {
  const mode = key.split("/")[1]!, N = Number(process.env.N ?? 80); if (process.argv[2] && !process.argv[2].split(",").includes(mode)) continue;
  for (const variant of e.variants) for (const short of [false, true]) {
    const f = Math.max(e.seats.min, e.seats.fill), big = [12, 30].map((n) => Math.min(n, e.seats.max)), rows = (process.env.COURT ? [[1, f], [f, f], [12, 12]] : [[1, f], [2, f], [f, f], ...[...new Set(big)].filter((n) => n > f).map((n) => [n, n])]).filter(([, n]) => n! <= e.seats.max).map(([people, seats]) => { let turns = 0; const line = [0.3, 0.5, 0.65, 0.8, 0.95].map((skill) => { const ps = Array.from({ length: N }, (_, i) => partie(e, { seed: i + 1, seats: seats!, people: people!, skill, variant, short })); turns += ps.reduce((a, p) => a + p.turn, 0); const rs = ps.map((p) => p.outcome.results[0]!); return `${String(Math.round((rs.filter((p) => p.won).length / N) * 100)).padStart(3)} % ${(rs.reduce((a, p) => a + p.stars, 0) / N).toFixed(1)}`; }).join("   "); return `${String(people).padStart(2)}/${String(seats).padEnd(2)} ${line}   ${(turns / N / 5).toFixed(1)} manches`; });
    console.log(`${mode} ${variant} ${short ? "court" : "long"}\n   ${rows.join("\n   ")}`);
  }
}
