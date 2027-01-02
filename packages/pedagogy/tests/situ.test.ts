/**
 * Situations (gen-situ-*.ts) : chaque réponse est recalculée par un oracle indépendant, à partir du texte
 * anglais, et chaque type de question montre vraiment plusieurs situations différentes.
 * arcade.test.ts vérifie en plus, comme pour toute variante : bonne réponse acceptée, mauvaise refusée,
 * écriture propre, pas de français dans l'anglais, six questions différentes au moins par niveau.
 */
import { describe, expect, it } from "vitest";
import { SITU_NAMES, arcadeKey, baseOf, generate } from "../src";
import { SITU_CASES } from "../src/arcade/gen-situ";
import { LESSON_GAMES } from "../src/arcade/coverage";
import { eq, ev } from "./arcade-oracle";
import { SITU_ORACLES_1 } from "./situ-oracle-1";
import { SITU_ORACLES_2 } from "./situ-oracle-2";
import { SITU_ORACLES_3 } from "./situ-oracle-3";
import { SITU_ORACLES_4 } from "./situ-oracle-4";
import { SITU_ORACLES_5 } from "./situ-oracle-5";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const ORACLES = { ...SITU_ORACLES_1, ...SITU_ORACLES_2, ...SITU_ORACLES_3, ...SITU_ORACLES_4, ...SITU_ORACLES_5 };
const seeds = Array.from({ length: 150 }, (_, k) => 3 + k * 7919);
const value = (s: Any): Any => (s.type === "NUMERIC" ? ev(s.expected) : s.type === "MULTI_STEP" ? s.parts.map((p: Any) => value(p.spec)) : s.correct);
const agree = (o: Any, v: Any): boolean => o === "ok" || (typeof o === "number" ? typeof v === "number" && eq(o, v) : Array.isArray(o) && Array.isArray(v) && o.length === v.length && o.every((x, k) => eq(x, v[k])));
/** Forme d'une situation : son texte sans les nombres. */
const shape = (s: string) => s.replace(/[−-]?\d+(?:[.,]\d+)?/g, "#").replace(/(on|off)(, (on|off))+/g, "~").slice(0, 60);

it("chaque situation a son oracle, et aucun oracle n'est orphelin", () => {
  expect(Object.keys(ORACLES).sort()).toEqual([...SITU_NAMES].sort());
});
it("chaque situation travaille une compétence rattachée à une leçon de maths", () => {
  const taught = new Set(Object.values(LESSON_GAMES).flat());
  expect(SITU_NAMES.filter((n) => !taught.has(baseOf(n)))).toEqual([]);
});
describe.each(SITU_NAMES.map((n) => [n] as const))("%s", (name) => {
  it("réponse recalculée par l'oracle, à chaque niveau, et toutes les situations sortent", () => {
    const shapes = new Set<string>();
    for (const d of [1, 2, 3] as const) for (const seed of seeds) {
      const en = generate(arcadeKey(name, "en"), seed, d), o = ORACLES[name]!(en as Any, d), v = value(en.spec);
      if (!agree(o, v)) expect.fail(`${name} d${d} graine ${seed} : ${en.statement} | ${en.question}\n  moteur ${JSON.stringify(v)} / oracle ${JSON.stringify(o)}`);
      shapes.add(shape(en.statement));
    }
    expect(SITU_CASES[name], "au moins quatre situations").toBeGreaterThanOrEqual(4);
    expect(shapes.size, "situations vues").toBeGreaterThanOrEqual(SITU_CASES[name]);
  });
});
