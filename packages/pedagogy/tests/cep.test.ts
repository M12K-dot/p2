/** CM2, préparation au CEP : chaque leçon a ses jeux, les épreuves blanches couvrent le programme, les 39 jeux déjà en ligne ne bougent pas. */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ARCADE_CHAPTERS, SCIENCE_CHAPTERS, SCIENCE_PROGRAMMES } from "../src/arcade-content";
import { GameRules } from "../src";
import { NOTION_NAMES, SCI_QUESTS, casOf, isCep, isFslc, isLettres, isSecondaire, type ScienceName } from "../src/arcade/sciences";
import { competencesOuvertes } from "../src/epreuve/programmes";

const BASES = ["MATH", "SCIENCES"], tout = SCIENCE_CHAPTERS.filter((c) => c.level === "CM2"), cm2 = tout.filter((c) => BASES.includes(c.subject)), lettres = tout.filter((c) => !BASES.includes(c.subject));
const programmes = SCIENCE_PROGRAMMES.filter((c) => c.level === "CM2" && BASES.includes(c.subject)), notions = NOTION_NAMES.filter((n) => isCep(n) && !isLettres(n) && !isFslc(n));
const notionOf = (g: string) => { const n = g.replace(/\.(fr|en)\.v1$/, ""); return /^cas-(.+)-\d+$/.exec(n)?.[1] ?? n; };

describe("préparation au CEP", () => {
  it("69 leçons, deux notions chacune, toutes jouées, six situations par notion", () => {
    const lessons = programmes.flatMap((p) => p.chapters.flatMap((h) => h.lessons));
    expect(programmes.map((p) => p.subject)).toEqual(["MATH", "SCIENCES"]);
    expect(lessons.length).toBe(69); expect(lessons.every((l) => l.gens.length === 2)).toBe(true);
    expect(notions.length).toBe(138); expect([...new Set(lessons.flatMap((l) => l.gens as readonly string[]))].sort()).toEqual([...notions].sort());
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
    expect(SCIENCE_CHAPTERS.filter((c) => c.level !== "CM2" && c.level !== "CLASS_6").flatMap((c) => c.games.flatMap((g) => g.rules.rounds)).filter((r) => isCep(r.generator.replace(/\.(fr|en)\.v1$/, "")))).toEqual([]);
    expect(tout.flatMap((c) => c.games.flatMap((g) => g.rules.rounds)).filter((r) => { const n = r.generator.replace(/\.(fr|en)\.v1$/, ""); return !isCep(n) || isFslc(n); })).toEqual([]);
  });
  it.each(["cep", "sci"])("dix épreuves blanches (%s) : douze leçons différentes, dans l'ordre, jamais deux fois la même question", (s) => {
    const papers = cm2.flatMap((c) => c.games).filter((g) => new RegExp(`-${s}-blanche-\\d+$`).test(g.code)), order = programmes[s === "cep" ? 0 : 1]!.chapters.filter((h) => !h.late).flatMap((h) => h.lessons), seen = new Set<string>();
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
  it("français, histoire, géographie, éducation civique, anglais, informatique, arts, sport, cultures : 93 leçons, deux notions et trois scènes chacune, trois jeux par leçon", () => {
    const progs = SCIENCE_PROGRAMMES.filter((c) => c.level === "CM2" && !BASES.includes(c.subject)), lessons = progs.flatMap((p) => p.chapters.flatMap((h) => h.lessons)), names = NOTION_NAMES.filter((n) => isLettres(n) && !isSecondaire(n));
    expect(Object.fromEntries(progs.map((p) => [p.subject, p.chapters.flatMap((h) => h.lessons).length]))).toEqual({ LANGUE_FRANCAISE: 28, HISTORY: 10, GEOGRAPHY: 11, ECM: 11, ANGLAIS: 10, ICT: 7, EDUCATION_ARTISTIQUE: 5, EPS: 3, CULTURES_NATIONALES: 8 });
    expect(lessons.flatMap((l) => l.gens as readonly string[]).sort()).toEqual([...names].sort()); expect(names.length).toBe(186);
    expect(names.filter((n) => casOf(n).length !== 3)).toEqual([]);
    for (const c of lettres) for (const l of c.lessons) expect(["", "-cas", "-controle"].filter((x) => !c.games.some((g) => g.code.endsWith(`-${l.slug.replace("lecon-", "")}${x}`))), l.slug).toEqual([]);
    expect(lettres.filter((c) => c.kind === "boss").length).toBe(9);
  });
  it("épreuves blanches des matières de lettres : leçons dans l'ordre, jamais deux fois la même question d'une épreuve à l'autre", () => {
    const by = new Map<string, string[][]>();
    for (const c of lettres) for (const g of c.games) if (/-blanche-\d+$/.test(g.code)) by.set(c.subject, [...(by.get(c.subject) ?? []), g.rules.rounds.map((r) => r.generator)]);
    expect(Object.fromEntries([...by].map(([k, v]) => [k, v.length]))).toEqual({ LANGUE_FRANCAISE: 10, HISTORY: 8, GEOGRAPHY: 8, ECM: 8, ANGLAIS: 8, ICT: 8, CULTURES_NATIONALES: 8 });
    for (const [k, papers] of by) { const all = papers.flat(); expect(new Set(all).size, k).toBe(all.length); expect(papers.every((p) => p.length >= 7), k).toBe(true); }
  });
  it("les jeux de maths du CM2 déjà en ligne sont inchangés", () => {
    const old = ARCADE_CHAPTERS.filter((c) => c.level === "CM2");
    expect(old.map((c) => `${c.slug} ${c.games.length}`)).toEqual(["jeux-nombres-operations 6", "jeux-fractions-decimaux 6", "jeux-mesures 6", "jeux-problemes 5", "jeux-memo 8", "jeux-defis 7", "jeux-boss 1"]);
    expect(createHash("sha256").update(JSON.stringify(old.flatMap((c) => c.games.map((g) => [g.code, g.name, g.rules])))).digest("hex").slice(0, 16)).toBe("df84a0e05b4501f2");
  });
  it("le lecteur d'épreuves ne voit pas les jeux du CM2", () => {
    for (const m of ["MATH", "PCT"] as const) expect([...competencesOuvertes({ curriculum: "CM-FR", level: "TROISIEME", track: null }, m).keys()].filter((n) => isCep(n) || isSecondaire(n))).toEqual([]);
  });
});
