import { ETINCELLE_ENGINES } from "../src/univers";
import { play } from "./univers-sim";
/** Banc d'équilibre, à lancer à la main : npx tsx tests/etincelle-bilan.ts [mode] */
for (const [key, e] of Object.entries(ETINCELLE_ENGINES)) {
  const mode = key.split("/")[1]!; if (process.argv[2] && process.argv[2] !== mode) continue;
  for (const variant of e.variants) for (const short of [false, true]) {
    const rows = [e.seats.fill, 12, 30].filter((n) => n <= e.seats.max).map((n) => `n=${n} ` + [0.3, 0.5, 0.65, 0.8, 0.95].map((skill) => { const ps = Array.from({ length: 60 }, (_, i) => play(e, { seed: i + 1, seats: n, skill, variant, short })); const won = ps.filter((p) => p.outcome.results[0]!.won).length, t = ps.reduce((a, p) => a + p.turns, 0) / 60, st = ps.reduce((a, p) => a + p.outcome.results[0]!.stars, 0) / 60; return `${Math.round((won / 60) * 100)}%/${t.toFixed(0)}t/${st.toFixed(1)}★`; }).join("  "));
    console.log(mode, variant, short ? "court" : "long", "\n   " + rows.join("\n   "));
  }
}
