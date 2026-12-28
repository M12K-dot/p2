/** Matières du secondaire en fiches : chaque classe a ses leçons, ses jeux, son combat, et ses épreuves blanches les années d'examen. */
import { describe, expect, it } from "vitest";
import { PHYSIQUE_CHIMIE, SCIENCE_PROGRAMMES, SECONDAIRE_CHAPTERS } from "../src/arcade-content";
import { GameRules, arcadeKey, generate, isLab } from "../src";
import { NOTION_NAMES, casOf, isSecondaire, type ScienceName } from "../src/arcade/sciences";
import { PLANCHES } from "../src/arcade/sciences/secondaire/planches";

const EXAMEN = new Set(["TROISIEME", "PREMIERE", "TERMINALE", "FORM_5", "UPPER_SIXTH"]);
/** Leçons écrites, classe par classe. */
const LECONS: Record<string, Record<string, number>> = {
  SIXIEME: { LANGUE_FRANCAISE: 10, ANGLAIS: 9, HISTORY: 8, GEOGRAPHY: 8, ECM: 7, SVTEEHB: 9, COMPUTER_SCIENCE: 7 },
  CINQUIEME: { LANGUE_FRANCAISE: 10, ANGLAIS: 9, HISTORY: 8, GEOGRAPHY: 8, ECM: 7, SVTEEHB: 9, COMPUTER_SCIENCE: 7 },
  QUATRIEME: { LANGUE_FRANCAISE: 10, ANGLAIS: 9, HISTORY: 8, GEOGRAPHY: 8, ECM: 7, SVTEEHB: 9, COMPUTER_SCIENCE: 7 },
  TROISIEME: { LANGUE_FRANCAISE: 10, ANGLAIS: 9, HISTORY: 8, GEOGRAPHY: 8, ECM: 7, SVTEEHB: 9, COMPUTER_SCIENCE: 7 },
  SECONDE: { LANGUE_FRANCAISE: 10, ANGLAIS: 8, HISTORY: 8, GEOGRAPHY: 8, ECM: 6, SVTEEHB: 9, COMPUTER_SCIENCE: 7 },
  PREMIERE: { LANGUE_FRANCAISE: 10, ANGLAIS: 8, HISTORY: 8, GEOGRAPHY: 8, ECM: 6, "SVTEEHB C,D": 10, "SVTEEHB A1,A2,A3,A4,A5,ABI": 6, COMPUTER_SCIENCE: 7 },
  TERMINALE: { LANGUE_FRANCAISE: 10, ANGLAIS: 8, HISTORY: 8, GEOGRAPHY: 8, ECM: 6, "SVTEEHB C,D": 12, COMPUTER_SCIENCE: 7, PHILOSOPHY: 12 },
  FORM_1: { ENGLISH_LANGUAGE: 8, FRENCH: 7, HISTORY: 7, GEOGRAPHY: 7, CITIZENSHIP: 6, BIOLOGY: 8, COMPUTER_SCIENCE: 7 },
  FORM_2: { ENGLISH_LANGUAGE: 8, FRENCH: 7, HISTORY: 7, GEOGRAPHY: 7, CITIZENSHIP: 6, BIOLOGY: 8, COMPUTER_SCIENCE: 7 },
  FORM_3: { ENGLISH_LANGUAGE: 8, FRENCH: 7, HISTORY: 7, GEOGRAPHY: 7, CITIZENSHIP: 6, BIOLOGY: 8, COMPUTER_SCIENCE: 7, ECONOMICS: 7, LITERATURE_ENGLISH: 5 },
  FORM_4: { ENGLISH_LANGUAGE: 8, FRENCH: 7, HISTORY: 7, GEOGRAPHY: 7, CITIZENSHIP: 6, BIOLOGY: 8, COMPUTER_SCIENCE: 7, ECONOMICS: 7, LITERATURE_ENGLISH: 5 },
  FORM_5: { ENGLISH_LANGUAGE: 8, FRENCH: 7, HISTORY: 7, GEOGRAPHY: 7, CITIZENSHIP: 6, BIOLOGY: 8, COMPUTER_SCIENCE: 7, ECONOMICS: 7, LITERATURE_ENGLISH: 5 },
  LOWER_SIXTH: { ENGLISH_LANGUAGE: 7, FRENCH: 6, HISTORY: 8, GEOGRAPHY: 8, BIOLOGY: 10, COMPUTER_SCIENCE: 7, ECONOMICS: 8, LITERATURE_ENGLISH: 6, PHILOSOPHY: 8 },
  UPPER_SIXTH: { ENGLISH_LANGUAGE: 7, FRENCH: 6, HISTORY: 8, GEOGRAPHY: 8, BIOLOGY: 10, COMPUTER_SCIENCE: 7, ECONOMICS: 8, LITERATURE_ENGLISH: 6, PHILOSOPHY: 8 },
};
const progs = SCIENCE_PROGRAMMES.filter((c) => c.chapters.some((h) => h.lessons.some((l) => l.gens.some(isSecondaire)))), names = NOTION_NAMES.filter(isSecondaire);

describe("matières du secondaire", () => {
  it("toutes les leçons prévues sont là, deux notions et trois scènes chacune", () => {
    const now: Record<string, Record<string, number>> = {};
    for (const p of progs) { const k = p.tracks.length ? `${p.subject} ${p.tracks.join()}` : p.subject; (now[p.level] ??= {})[k] = p.chapters.flatMap((h) => h.lessons).length; }
    expect(now).toEqual(LECONS);
    expect(progs.flatMap((p) => p.chapters.flatMap((h) => h.lessons.flatMap((l) => l.gens as readonly string[]))).sort()).toEqual([...names].sort());
    expect(names.filter((n) => casOf(n as ScienceName).length !== 3)).toEqual([]);
  });
  it("chaque leçon a son jeu, son entraînement et son contrôle ; chaque matière a son combat", () => {
    for (const c of SECONDAIRE_CHAPTERS) for (const l of c.lessons) expect(["", "-cas", "-controle"].filter((x) => !c.games.some((g) => g.code.endsWith(`-${l.slug.replace("lecon-", "")}${x}`))), `${c.level} ${c.slug} ${l.slug}`).toEqual([]);
    expect(SECONDAIRE_CHAPTERS.filter((c) => c.kind === "boss").length).toBe(progs.length);
    expect(new Set(SECONDAIRE_CHAPTERS.filter((c) => c.kind === "boss").map((c) => c.title)).size).toBe(progs.length);
  });
  it("les années d'examen ont huit épreuves blanches par matière, sans question répétée", () => {
    for (const p of progs) {
      const papers = SECONDAIRE_CHAPTERS.filter((c) => c.level === p.level && c.subject === p.subject && c.tracks.join() === p.tracks.join()).flatMap((c) => c.games).filter((g) => /-blanche-\d+$/.test(g.code)), all = papers.flatMap((g) => g.rules.rounds.map((r) => r.generator));
      expect(papers.length, `${p.level} ${p.subject}`).toBe(EXAMEN.has(p.level) ? 8 : 0); expect(new Set(all).size).toBe(all.length);
      papers.forEach((g) => { GameRules.parse(g.rules); expect(g.pitch).not.toContain("CEP"); });
    }
  });
  it("les trois niveaux sont ouverts, et aucune notion ne passe en physique ou en chimie", () => {
    expect(SECONDAIRE_CHAPTERS.flatMap((c) => c.games.flatMap((g) => g.rules.rounds)).filter((r) => r.max)).toEqual([]);
    expect(PHYSIQUE_CHIMIE.flatMap((c) => c.lessons.flatMap((l) => l.exercises)).filter((e) => isSecondaire(e.generator.replace(/\.(fr|en)\.v1$/, "")))).toEqual([]);
  });
  it("on ne fait pas que relier et trier : chaque classe a au moins six façons de répondre dans chaque matière (cinq en langue)", () => {
    for (const p of progs) {
      const kinds = new Map<string, number>(); let n = 0;
      for (const g of p.chapters.flatMap((h) => h.lessons.flatMap((l) => l.gens))) for (const x of [g, ...casOf(g)]) { const s = generate(arcadeKey(x, p.curriculum === "CM-EN" ? "en" : "fr"), 3, 1).spec, k = !isLab(s) || s.type !== "PLACE" ? s.type : s.text !== undefined ? "TROUS" : s.pic.length ? "DESSIN" : s.spots.some((z) => z.many) ? "TRI" : "RELIER"; kinds.set(k, (kinds.get(k) ?? 0) + 1); n++; }
      expect(kinds.size, `${p.level} ${p.subject}`).toBeGreaterThanOrEqual(["FRENCH", "ENGLISH_LANGUAGE", "LANGUE_FRANCAISE", "ANGLAIS", "LITERATURE_ENGLISH"].includes(p.subject) ? 5 : 6);
      expect(((kinds.get("TRI") ?? 0) + (kinds.get("RELIER") ?? 0)) / n, `${p.level} ${p.subject}`).toBeLessThanOrEqual(0.52);
    }
  });
  it("planches : une case par étiquette, dans le cadre, sans chevauchement, et un vrai dessin", () => {
    for (const [name, p] of Object.entries(PLANCHES)) {
      expect(p.pic.length, name).toBeGreaterThan(5); expect(p.pic.length + p.spots.length, name).toBeLessThanOrEqual(80); expect(p.spots.length, name).toBeLessThanOrEqual(9);
      p.spots.forEach(([x, y, w, h], i) => { expect(x >= 0 && y >= 0 && x + w <= p.w && y + h <= p.h, `${name} ${i}`).toBe(true); p.spots.slice(i + 1).forEach(([a, b, c, d]) => expect(x + w <= a || a + c <= x || y + h <= b || b + d <= y, `${name} ${i}`).toBe(true)); });
    }
  });
});
