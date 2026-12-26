/** Class 6, sous-système anglophone : chaque leçon a ses jeux, les épreuves blanches couvrent le programme, tout est en anglais, rien d'ancien ne bouge. */
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ARCADE_CHAPTERS, FSLC_CHAPTERS, SCIENCE_PROGRAMMES } from "../src/arcade-content";
import { GameRules, localeOfGenerator } from "../src";
import { NOTION_NAMES, casOf, isCep, isFslc, isLettres, type ScienceName } from "../src/arcade/sciences";

const progs = SCIENCE_PROGRAMMES.filter((c) => c.level === "CLASS_6"), BASES = ["MATH", "SCIENCES"];
const nameOf = (g: string) => g.replace(/\.(fr|en)\.v1$/, ""), notionOf = (g: string) => /^cas-(.+)-\d+$/.exec(nameOf(g))?.[1] ?? nameOf(g);

describe("Class 6", () => {
  it("dix matières ; toute notion écrite pour Class 6 est enseignée", () => {
    expect(Object.fromEntries(progs.map((p) => [p.subject, p.chapters.flatMap((h) => h.lessons).length]))).toEqual({ MATH: 40, SCIENCES: 31, ENGLISH_LANGUAGE: 15, FRENCH: 8, HISTORY: 6, GEOGRAPHY: 7, CITIZENSHIP: 5, ICT: 5, EDUCATION_ARTISTIQUE: 4, EPS: 2, CULTURES_NATIONALES: 2 });
    const taught = progs.flatMap((p) => p.chapters.flatMap((h) => h.lessons.flatMap((l) => l.gens as readonly string[])));
    expect(new Set(taught).size).toBe(taught.length);
    expect(NOTION_NAMES.filter((n) => isFslc(n) && !taught.includes(n))).toEqual([]);
    expect(taught.filter((n) => isLettres(n) || !isCep(n))).toEqual([]); // rien du français, de l'histoire… du CM2
    expect(taught.filter((n) => casOf(n as ScienceName).length < 3)).toEqual([]);
  });
  it("chaque leçon a son jeu, un jeu en situation et un contrôle ; les huit grandes matières ont leur combat", () => {
    for (const c of FSLC_CHAPTERS) for (const l of c.lessons) expect(["", "-cas", "-controle"].filter((x) => !c.games.some((g) => g.code.endsWith(`-${l.slug.replace("lecon-", "")}${x}`))), l.slug).toEqual([]);
    expect(FSLC_CHAPTERS.filter((c) => c.kind === "boss").map((c) => c.subject)).toEqual(["MATH", "SCIENCES", "ENGLISH_LANGUAGE", "FRENCH", "HISTORY", "GEOGRAPHY", "CITIZENSHIP", "ICT"]);
    const codes = [...ARCADE_CHAPTERS.filter((c) => c.level === "CLASS_6"), ...FSLC_CHAPTERS].flatMap((c) => c.games.map((g) => g.code)); expect(new Set(codes).size).toBe(codes.length);
    const slugs = [...ARCADE_CHAPTERS.filter((c) => c.level === "CLASS_6"), ...FSLC_CHAPTERS].map((c) => c.slug); expect(new Set(slugs).size).toBe(slugs.length);
  });
  it("tout est en anglais : ni accent ni mot du système francophone hors du cours de français", () => {
    for (const c of FSLC_CHAPTERS) {
      expect([c.curriculum, c.locale]).toEqual(["CM-EN", "en"]);
      for (const g of c.games) { GameRules.parse(g.rules); for (const r of [...g.rules.rounds, ...(g.rules.boss?.extraRounds ?? [])]) expect(localeOfGenerator(r.generator)).toBe("en"); expect(`${g.name} ${g.pitch}`, g.code).not.toMatch(/[éèêàçùôî«»œ]|\bCEP\b|\bCM[12]\b/); }
      if (c.subject !== "FRENCH") expect(JSON.stringify([c.title, c.summary, c.skills, c.lessons.map((l) => [l.title, l.explanation, l.workedExample])]), c.slug).not.toMatch(/[éèêàçùôî«»œ]|\bCEP\b|\b(CP|CE[12]|CM[12])\b/);
    }
  });
  it.each(BASES)("dix épreuves blanches (%s) : douze leçons différentes, dans l'ordre, jamais deux fois la même question", (subject) => {
    const papers = FSLC_CHAPTERS.filter((c) => c.subject === subject).flatMap((c) => c.games).filter((g) => /-blanche-\d+$/.test(g.code)), order = progs.find((p) => p.subject === subject)!.chapters.flatMap((h) => h.lessons), seen = new Set<string>();
    expect(papers.length).toBe(10); expect(papers[0]!.name).toMatch(/^Mock paper 1: /);
    for (const p of papers) {
      const at = p.rules.rounds.map((r) => order.findIndex((l) => (l.gens as readonly string[]).includes(notionOf(r.generator))));
      expect(new Set(at).size, p.code).toBe(12); expect(at, p.code).toEqual([...at].sort((a, b) => a - b)); expect(at.includes(-1)).toBe(false);
      for (const r of p.rules.rounds) { expect(seen.has(r.generator), `${p.code} ${r.generator}`).toBe(false); seen.add(r.generator); }
    }
    expect(new Set([...seen].map((g) => order.findIndex((l) => (l.gens as readonly string[]).includes(notionOf(g))))).size).toBe(order.length - 1);
  });
  it("épreuves blanches des autres matières : jamais deux fois la même question d'une épreuve à l'autre", () => {
    for (const subject of ["ENGLISH_LANGUAGE", "FRENCH", "HISTORY", "GEOGRAPHY", "CITIZENSHIP", "ICT"]) {
      const papers = FSLC_CHAPTERS.filter((c) => c.subject === subject).flatMap((c) => c.games).filter((g) => /-blanche-\d+$/.test(g.code)).map((g) => g.rules.rounds.map((r) => r.generator)), all = papers.flat();
      expect(papers.length, subject).toBeGreaterThanOrEqual(8); expect(new Set(all).size, subject).toBe(all.length); expect(papers.every((p) => p.length >= 5), subject).toBe(true);
    }
  });
  it("les jeux de maths de Class 6 déjà en ligne sont inchangés", () => {
    const old = ARCADE_CHAPTERS.filter((c) => c.level === "CLASS_6");
    expect(createHash("sha256").update(JSON.stringify(old.flatMap((c) => c.games.map((g) => [g.code, g.name, g.rules])))).digest("hex").slice(0, 16)).toBe("075f1fa94e663c12");
  });
});
