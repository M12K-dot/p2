import { Rng } from "../src/rng";
import { domaine, botScore, botSkill, holdBack, type Engine, type Move } from "../src/univers";
import type { TaupeState } from "../src/univers/domaine/taupe";
import { TOPICS } from "./univers-sim";
/**
 * La Taupe, rôle par rôle : ce que gagne un élève quand il est la taupe, et quand il creuse. À la main :
 * npx tsx tests/domaine-taupe-equilibre.ts. Un élève taupe renseigne dès qu'il le peut (`hardie`) ou de temps en temps, comme un guerrier (`prudente`).
 */
export type Jeu = { seed: number; seats: number; people: number; skill: number; variant?: string; short?: boolean; style?: "hardie" | "prudente"; /** Réussite des autres élèves, 70 % sinon. */ autres?: number; /** Le rôle voulu pour le premier élève. */ role: "taupe" | "mineur" };
const E = domaine.DOMAINE_ENGINES["domaine/la-taupe"] as Engine<TaupeState, unknown>;
export function jouer(o: Jeu) {
  const who = (r: Rng) => Array.from({ length: o.seats }, (_, i) => ({ student: i < o.people, real: i < o.people, team: 0, skill: i === 0 ? o.skill : i < o.people ? o.autres ?? 0.7 : botSkill(r) }));
  for (let k = 0; ; k++) {
    let found = 0;
    const r = new Rng(o.seed * 7919 + k * 104729 + 1), all = who(r), seed = o.seed * 1009 + k;
    let s = E.setup({ seed, seats: all.map((w) => ({ bot: !w.real, skill: w.skill, team: 0 })), topics: TOPICS, rules: E.rules.parse({}), difficulty: 1, variant: o.variant ?? "une", short: o.short ?? false, week: 0 });
    if (s.agents[0]!.mole !== (o.role === "taupe")) continue;
    for (let turn = 1; turn < 200; turn++) {
      const moves: Move<unknown>[] = [];
      for (let i = 0; i < o.seats; i++) if (E.active(s, i)) {
        let c = E.check(s, i, E.bot(s, i, r)); if (i < o.people && s.agents[i]!.mole && !s.council && o.style !== "prudente" && (s.agents[i]!.shown || s.leaks.at(-1)?.round !== s.round - 1)) c = E.check(s, i, { renseigner: r.int(0, 2) });
        const d = E.demand(s, i, c), score = d ? botScore(all[i]!.skill, d.difficulty, r) : 1; moves.push({ seat: i, choice: c, score, strength: score });
      }
      const x = E.resolve(s, holdBack(E, s, moves, all).moves, r); s = x.state; if (!found && s.agents[0]!.shown) found = s.round - 1; if (x.outcome) return { outcome: x.outcome, state: s, turn, found };
    }
  }
}
export function taux(o: Omit<Jeu, "seed">, N = 400) { let won = 0, shown = 0, stars = 0, at = 0, leaks = 0; for (let i = 1; i <= N; i++) { const p = jouer({ ...o, seed: i }), me = p.outcome.results[0]!; won += Number(me.won); stars += me.stars; shown += Number(p.found > 0); at += p.found; leaks += p.state.agents[0]!.leaks; } return { won: won / N, shown: shown / N, stars: stars / N, found: at / (shown || 1), leaks: leaks / N }; }
if (process.argv[1]?.endsWith("domaine-taupe-equilibre.ts")) {
  const N = Number(process.env.N ?? 400), pc = (x: number) => `${String(Math.round(x * 100)).padStart(3)} %`;
  console.log("élèves/places  longueur  | taupe hardie 50 / 70 / 90 % (à 70 : démasquée, quand, renseigne) | prudente à 70 | mineur 50 / 70 / 90 %. Les autres élèves sont à 70 %.");
  for (const variant of ["une", "deux"]) for (const [people, seats] of [[1, 5], [1, 6], [1, 8], [1, 12], [2, 6], [3, 6], [6, 6], [4, 8], [8, 8], [14, 14]] as const) for (const short of [false, true]) {
    if (variant === "deux" && seats < 7) continue; const base = { seats, people, variant, short }, m = [0.5, 0.7, 0.9].map((skill) => taux({ ...base, skill, role: "taupe" }, N)), p = taux({ ...base, skill: 0.7, role: "taupe", style: "prudente" }, N), d = [0.5, 0.7, 0.9].map((skill) => taux({ ...base, skill, role: "mineur" }, N));
    console.log(`${variant.padEnd(5)}${String(people).padStart(2)}/${String(seats).padEnd(3)} ${short ? "court" : "long "} | ${m.map((x) => pc(x.won)).join(" ")} (${pc(m[1]!.shown)}, manche ${m[1]!.found.toFixed(1)}, ${m[1]!.leaks.toFixed(1)} fois) | ${pc(p.won)} | ${d.map((x) => pc(x.won)).join(" ")}`);
  }
}
