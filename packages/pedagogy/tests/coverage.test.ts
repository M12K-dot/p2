import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ARCADE_NAMES, CLASSES } from "../src";
import { LESSON_GAMES, MATH_PROGRAMMES } from "../src/arcade/coverage";

const DIR = join(__dirname, "../../../contenu/programmes/prepa-cm/syllabus");
type File = { subject: string; chapters: { items: { code: string; text: string }[] }[] };
const files = readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(DIR, f), "utf8")) as File] as const);
const maths = files.filter(([, d]) => d.subject === "MATH" || d.subject === "FMATH");

/** Chaque type de question listé pour une leçon doit être joué dans au moins une classe du programme. */
/** Types de question joués dans les jeux d'une classe, visibles par au moins une des séries. */
function played(level: string, tracks?: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const k of CLASSES.filter((c) => c.level === level)) for (const ch of k.chapters) {
    if (tracks && ch.tracks && !ch.tracks.some((t) => tracks.includes(t))) continue;
    for (const g of ch.games) for (const x of g[2]) out.add(x.split(":")[0]!);
  }
  return out;
}
export function gaps(): { code: string; programme: string; text: string; why: string }[] {
  const out: { code: string; programme: string; text: string; why: string }[] = [];
  for (const [id, d] of maths) for (const ch of d.chapters) for (const it of ch.items) {
    const gens = LESSON_GAMES[it.code], scopes = MATH_PROGRAMMES[id] ?? [];
    if (!gens) { out.push({ code: it.code, programme: id, text: it.text, why: "aucun jeu prévu" }); continue; }
    const unknown = gens.filter((g) => !(ARCADE_NAMES as readonly string[]).includes(g));
    const missing = gens.filter((g) => !scopes.some((s) => played(s.level, s.tracks).has(g)));
    if (missing.length === 0) continue;
    out.push({ code: it.code, programme: id, text: it.text, why: unknown.length ? `à écrire : ${unknown.join(", ")}` : `pas encore joué en ${scopes.map((s) => s.level).join(", ")} : ${missing.join(", ")}` });
  }
  return out;
}

describe("chaque leçon de maths de chaque programme a ses jeux", () => {
  it("chaque programme de maths est rattaché à une classe", () => {
    expect(maths.map(([id]) => id).filter((id) => !MATH_PROGRAMMES[id])).toEqual([]);
    expect(maths.length).toBe(Object.keys(MATH_PROGRAMMES).length);
  });
  it("aucune leçon sans jeu", () => {
    const g = gaps(), total = maths.reduce((s, [, d]) => s + d.chapters.reduce((t, c) => t + c.items.length, 0), 0);
    if (process.env.COVERAGE_REPORT) console.log(`${total - g.length}/${total} leçons couvertes\n${g.map((x) => `${x.code} (${x.programme}) : ${x.why}`).join("\n")}`);
    // Chaque leçon de maths de chaque programme a ses jeux ; si un trou réapparaît, il est listé ici.
    expect(g.map((x) => `${x.code} : ${x.why}`)).toEqual(PENDING);
    expect(g.length).toBe(0);
  });
  it("aucune leçon fantôme : chaque code de la carte existe dans un programme", () => {
    const codes = new Set(maths.flatMap(([, d]) => d.chapters.flatMap((c) => c.items.map((i) => i.code))));
    expect(Object.keys(LESSON_GAMES).filter((k) => !codes.has(k))).toEqual([]);
  });
});

/** Leçons de maths encore sans jeu : aucune depuis le 25 déc. 2026. */
const PENDING: string[] = [];
