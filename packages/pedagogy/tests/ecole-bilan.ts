/** Mesure des quinze modes du lycée : `npx tsx tests/ecole-bilan.ts [parties]`. Le savoir doit peser plus que le reste. */
import { ECOLE_ENGINES } from "../src/univers/ecole-des-jeux";
import { FACTS, play } from "./univers-sim";
void FACTS;
const N = Number(process.argv[2] ?? 120);
for (const [key, e] of Object.entries(ECOLE_ENGINES)) for (const short of [false, true]) {
  const n = Math.max(e.seats.fill, e.teams ? 2 : 1); let fort = 0, faible = 0, pareil = 0, tours = 0, any = 0; const pts: number[] = [];
  for (let s = 1; s <= N; s++) {
    const seat = s % n, who = (x: number, y: number) => Array.from({ length: n }, (_, i) => (i === seat || (e.teams && i % 2 === seat % 2) ? x : y));
    const a = play(e, { seed: s, seats: n, skill: who(0.92, 0.55), short }), b = play(e, { seed: s + 999, seats: n, skill: who(0.35, 0.65), short }), c = play(e, { seed: s + 5000, seats: n, skill: 0.65, short });
    fort += Number(a.outcome.results[seat]!.won); faible += Number(b.outcome.results[seat]!.won); pareil += Number(c.outcome.results[seat]!.won); any += Number(c.outcome.won); tours += a.turns; pts.push(...c.outcome.results.map((r) => r.score));
  }
  pts.sort((x, y) => x - y); const q = (k: number) => pts[Math.floor(k * (pts.length - 1))];
  console.log(key.split("/")[1]!.padEnd(30), short ? "courte" : "longue", `n=${n} tours=${(tours / N).toFixed(1)} fort=${((100 * fort) / N).toFixed(0)}% égal=${((100 * pareil) / N).toFixed(0)}% faible=${((100 * faible) / N).toFixed(0)}% partie gagnée=${((100 * any) / N).toFixed(0)}% points ${q(0)}/${q(0.5)}/${q(1)}`);
}
