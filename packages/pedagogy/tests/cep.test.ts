/** CM2, préparation au CEP : chaque leçon a ses jeux, les épreuves blanches couvrent le programme, les 39 jeux déjà en ligne ne bougent pas. */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ARCADE_CHAPTERS, SCIENCE_CHAPTERS, SCIENCE_PROGRAMMES } from "../src/arcade-content";
import { GameRules } from "../src";
import { NOTION_NAMES, SCI_QUESTS, casOf, isCep, type ScienceName } from "../src/arcade/sciences";
import { competencesOuvertes } from "../src/epreuve/programmes";

const cm2 = SCIENCE_CHAPTERS.filter((c) => c.level === "CM2"), programmes = SCIENCE_PROGRAMMES.filter((c) => c.level === "CM2"), notions = NOTION_NAMES.filter(isCep);
const notionOf = (g: string) => { const n = g.replace(/\.(fr|en)\.v1$/, ""); return /^cas-(.+)-\d+$/.exec(n)?.[1] ?? n; };

describe("préparation au CEP", () => {
  it("65 leçons, deux notions chacune, toutes jouées, six situations par notion", () => {
    const lessons = programmes.flatMap((p) => p.chapters.flatMap((h) => h.lessons));
    expect(programmes.map((p) => p.subject)).toEqual(["MATH", "SCIENCES"]);
    expect(lessons.length).toBe(65); expect(lessons.every((l) => l.gens.length === 2)).toBe(true);
    expect(notions.length).toBe(130); expect([...new Set(lessons.flatMap((l) => l.gens as readonly string[]))].sort()).toEqual([...notions].sort());
    expect(notions.filter((n) => casOf(n as ScienceName).length !== 6)).toEqual([]);
    expect(Object.keys(SCI_QUESTS).filter((q) => q.startsWith("cep")).length).toBe(28);
  });
  it("chaque leçon a son jeu, deux jeux en situation et un contrôle", () => {
    for (const c of cm2) for (const l of c.lessons) {
      const root = `jeux-cm2-${c.subject === "MATH" ? "cep" : "sci"}-${l.slug.replace("lecon-", "")}`;
      expect(["", "-cas", "-cas-2", "-controle"].filter((x) => !c.games.some((g) => g.code === root + x)), root).toEqual([]);
    }
    expect(cm2.filter((c) => c.kind === "boss").map((c) => c.title)).toEqual(["Le Jury du CEP", "La Gardienne de la forêt"]);
  });
  it("aucun mélange avec les autres classes", () => {
    expect(SCIENCE_CHAPTERS.filter((c) => c.level !== "CM2").flatMap((c) => c.games.flatMap((g) => g.rules.rounds)).filter((r) => isCep(r.generator.replace(/\.(fr|en)\.v1$/, "")))).toEqual([]);
    expect(cm2.flatMap((c) => c.games.flatMap((g) => g.rules.rounds)).filter((r) => !isCep(r.generator.replace(/\.(fr|en)\.v1$/, "")))).toEqual([]);
  });
  it.each(["cep", "sci"])("dix épreuves blanches (%s) : douze leçons différentes, dans l'ordre, jamais deux fois la même question", (s) => {
    const papers = cm2.flatMap((c) => c.games).filter((g) => new RegExp(`-${s}-blanche-\\d+$`).test(g.code)), order = programmes[s === "cep" ? 0 : 1]!.chapters.flatMap((h) => h.lessons), seen = new Set<string>();
    const rank = (n: string) => order.findIndex((l) => (l.gens as readonly string[]).includes(n));
    expect(papers.length).toBe(10);
    for (const p of papers) {
      GameRules.parse(p.rules);
      const at = p.rules.rounds.map((r) => rank(notionOf(r.generator)));
      expect(at.length, p.code).toBe(12); expect(new Set(at).size, p.code).toBe(12); expect(at, p.code).toEqual([...at].sort((a, b) => a - b)); expect(at.includes(-1)).toBe(false);
      for (const r of p.rules.rounds) { expect(seen.has(r.generator), `${p.code} ${r.generator}`).toBe(false); seen.add(r.generator); }
    }
    // toutes les leçons tombent au moins trois fois sur les dix épreuves (sauf la méthode, qui a ses propres jeux)
    const times = new Map<number, number>(); for (const g of seen) times.set(rank(notionOf(g)), (times.get(rank(notionOf(g))) ?? 0) + 1);
    expect(times.size).toBe(order.length - 1); expect(Math.min(...times.values())).toBeGreaterThanOrEqual(3);
  });
  it("les jeux de maths du CM2 déjà en ligne sont inchangés", () => {
    const old = ARCADE_CHAPTERS.filter((c) => c.level === "CM2");
    expect(old.map((c) => `${c.slug} ${c.games.length}`)).toEqual(["jeux-nombres-operations 6", "jeux-fractions-decimaux 6", "jeux-mesures 6", "jeux-problemes 5", "jeux-memo 8", "jeux-defis 7", "jeux-boss 1"]);
    expect(createHash("sha256").update(JSON.stringify(old.flatMap((c) => c.games.map((g) => [g.code, g.name, g.rules])))).digest("hex").slice(0, 16)).toBe("df84a0e05b4501f2");
  });
  it("le lecteur d'épreuves ne voit pas les jeux du CM2", () => {
    for (const m of ["MATH", "PCT"] as const) expect([...competencesOuvertes({ curriculum: "CM-FR", level: "TROISIEME", track: null }, m).keys()].filter(isCep)).toEqual([]);
  });
});
