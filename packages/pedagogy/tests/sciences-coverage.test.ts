/**
 * Couverture des programmes de physique et de chimie : chaque leçon des listes
 * nationales relevées (data/programmes-sciences) et chaque notion des
 * programmes Prépa CM a un jeu de manipulation dans sa classe.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ARCADE_CHAPTERS, PREPA_HORS_SCIENCES, PREPA_SCIENCES, SCIENCE_CHAPTERS, SCIENCE_PROGRAMMES } from "../src/arcade-content";
import { GameRules, applyRound, currentRound, generate, grade, initialState, isLab, isBoard } from "../src";
import { NOTION_NAMES, SCIENCE_NAMES, SCI_QUESTS, casOf } from "../src/arcade/sciences";
import { BOSS_KEYS } from "../src/arcade/sciences/boss";
import { sampleAnswer } from "./sample-answer";

type Sheet = { classes: { level: string; subject: string; tracks?: string[]; modules: { title: string; lessons: string[] }[] }[] };
const sheet = (f: string) => JSON.parse(readFileSync(join(__dirname, "../data/programmes-sciences", f), "utf8")) as Sheet;
const SHEETS: readonly (readonly [curriculum: string, sheet: Sheet])[] = [["CM-EN", sheet("physics-en.json")], ["CM-EN", sheet("chemistry-en.json")], ["CM-FR", sheet("fr.json")]];
/** Numéros des leçons couvertes dans une classe, une matière et une série. */
const idsOf = (level: string, subjects: readonly string[], track?: string) => new Set(SCIENCE_PROGRAMMES.filter((c) => c.level === level && subjects.includes(c.subject) && (!track || !c.tracks.length || c.tracks.includes(track)))
  .flatMap((c) => c.chapters.flatMap((h) => h.lessons.flatMap((l) => l.id.split("+")))));
const playedIn = (level: string, subject: string, track?: string) => new Set(SCIENCE_PROGRAMMES.filter((c) => c.level === level && c.subject === subject && (!track || !c.tracks.length || c.tracks.includes(track))).flatMap((c) => c.chapters.flatMap((h) => h.lessons.flatMap((l) => l.gens as readonly string[]))));

describe("chaque leçon de physique et de chimie a son jeu", () => {
  it("listes nationales : aucune leçon oubliée, aucune leçon inventée", () => {
    const missing: string[] = []; let total = 0;
    for (const [, s] of SHEETS) for (const c of s.classes) {
      const lessons = c.modules.flatMap((m) => m.lessons), est = c.level === "EST_3_4", tracks = c.level === "SECONDE" || !c.tracks?.length ? [undefined] : c.tracks;
      total += lessons.length;
      for (const t of tracks) {
        const ids = idsOf(est ? "CAP" : c.level, est ? ["PHYSICS", "CHEMISTRY"] : [c.subject], t), numbered = [...ids].filter((i) => /^\d{3}$/.test(i));
        lessons.forEach((l, i) => { if (!ids.has(String(i + 1).padStart(3, "0"))) missing.push(`${c.level} ${c.subject} ${t ?? ""} ${i + 1} ${l}`); });
        if (numbered.length !== lessons.length) missing.push(`${c.level} ${c.subject} : ${numbered.length} jeux pour ${lessons.length} leçons`);
      }
    }
    expect(missing).toEqual([]);
    expect(total).toBe(1184);
  });
  it("programmes Prépa CM : la notion principale de chaque point est jouée dans sa classe et ses séries", () => {
    const DIR = join(__dirname, "../../../contenu/programmes/prepa-cm/syllabus"), codes: string[] = [];
    for (const f of readdirSync(DIR).filter((x) => x.endsWith(".json"))) {
      const d = JSON.parse(readFileSync(join(DIR, f), "utf8")) as { subject: string; chapters: { items: { code: string }[] }[] };
      if (["PHY", "CHI", "PCT", "PC"].includes(d.subject)) codes.push(...d.chapters.flatMap((c) => c.items.map((i) => i.code)));
    }
    const known = [...PREPA_SCIENCES.map((p) => p.code), ...PREPA_HORS_SCIENCES];
    expect(codes.filter((c) => !known.includes(c))).toEqual([]);
    // Terminale TI : trois points ajoutés à Prépa CM après la reprise des programmes dans P2.
    expect(known.filter((c) => !codes.includes(c)).sort()).toEqual(["TLE-TI.CHI.ACIDE_BASE", "TLE-TI.PHY.NEWTON", "TLE-TI.PHY.RC"]);
    const gaps = PREPA_SCIENCES.flatMap((p) => (p.tracks ?? [undefined]).filter((t) => !p.levels.some((l) => playedIn(l, p.subject, t).has(p.gens[0]!))).map((t) => `${p.code} ${t ?? ""}`));
    expect(gaps).toEqual([]);
  });
  it("chaque type de jeu sert au moins une leçon", () => {
    const used = new Set(SCIENCE_PROGRAMMES.flatMap((c) => c.chapters.flatMap((h) => h.lessons.flatMap((l) => l.gens as string[]))));
    expect(NOTION_NAMES.filter((n) => !used.has(n))).toEqual([]);
    const played = new Set(SCIENCE_CHAPTERS.flatMap((c) => c.lessons.flatMap((l) => l.exercises).concat(c.pool).map((e) => e.generator.split(".")[0]!)));
    expect(SCIENCE_NAMES.filter((n) => !played.has(n))).toEqual([]);
  });
});

const CLOSED = new Set(["CAP", "BT", "BTS_1", "BTS_2", "CONCOURS_BAC"]);
describe("chapitres de physique et de chimie", () => {
  const all = [...ARCADE_CHAPTERS, ...SCIENCE_CHAPTERS], games = SCIENCE_CHAPTERS.flatMap((c) => c.games);
  const twice = (xs: string[]) => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];
  it("ni code ni adresse en double, même avec les maths", () => {
    expect(twice(all.map((c) => `${c.curriculum}/${c.level}/${c.slug}`))).toEqual([]);
    const codes = all.flatMap((c) => c.games.map((g) => g.code)); expect(codes.length).toBe(new Set(codes).size);
    const skills = all.flatMap((c) => c.skills.map((s) => s.code)); expect(skills.length).toBe(new Set(skills).size);
    for (const c of SCIENCE_CHAPTERS) expect(twice(c.lessons.map((l) => l.slug)), c.slug).toEqual([]);
    expect(games.filter((g) => !/^jeux-[a-z0-9-]+$/.test(g.code)).map((g) => g.code)).toEqual([]);
  });
  it("chaque compétence d'un exercice existe dans la même classe, la même matière et les mêmes séries", () => {
    const owned = new Set(SCIENCE_CHAPTERS.flatMap((c) => c.skills.map((s) => `${c.level}/${c.subject}/${c.tracks.join()}/${s.code}`)));
    const lost = SCIENCE_CHAPTERS.flatMap((c) => [...c.pool, ...c.lessons.flatMap((l) => l.exercises)].filter((e) => !owned.has(`${c.level}/${c.subject}/${c.tracks.join()}/${e.skill}`)).map((e) => e.skill));
    expect(lost).toEqual([]);
  });
  it("chaque manche a son exercice dans le chapitre, à tous les niveaux qu'elle ouvre", () => {
    const lost: string[] = [];
    for (const c of SCIENCE_CHAPTERS) {
      const have = new Set([...c.pool, ...c.lessons.flatMap((l) => l.exercises)].map((e) => `${e.generator}/${e.difficulty}`));
      for (const g of c.games) for (const r of [...g.rules.rounds, ...(g.rules.boss?.extraRounds ?? [])]) for (let d = 1; d <= (r.max ?? 3); d++) if (!have.has(`${r.generator}/${d}`)) lost.push(`${g.code} ${r.generator} ${d}`);
    }
    expect(lost).toEqual([]);
  });
  it("chaque leçon d'une classe ouverte a son jeu en situation, avec au moins trois vraies situations", () => {
    const poor = SCIENCE_PROGRAMMES.filter((c) => !CLOSED.has(c.level)).flatMap((c) => c.chapters.flatMap((h) => h.lessons.filter((l) => new Set(l.gens.flatMap(casOf)).size < 3).map((l) => `${c.level} ${c.subject} ${l.title}`)));
    expect(poor).toEqual([]);
    for (const c of SCIENCE_CHAPTERS) if (!CLOSED.has(c.level)) expect(c.games.filter((g) => g.code.endsWith("-cas")).length, c.slug).toBe(c.lessons.length);
  });
  it("les jeux déjà en ligne gardent leur code et leur place : les nouveaux viennent toujours après", () => {
    for (const c of SCIENCE_CHAPTERS) { const kind = c.games.map((g) => (g.code.includes("-quete-") ? 2 : g.code.endsWith("-cas") ? 1 : 0)); expect(kind, c.slug).toEqual([...kind].sort()); }
  });
  it("une page de chapitre reste courte : huit leçons au plus, quatre quêtes au plus", () => {
    expect(SCIENCE_CHAPTERS.filter((c) => c.lessons.length > 8 || c.games.length > 20 || c.games.filter((g) => g.code.includes("-quete-")).length > 4).map((c) => `${c.level}/${c.slug} ${c.lessons.length} ${c.games.length}`)).toEqual([]);
  });
  it("quêtes : au moins deux par classe et par matière ouvertes, jamais deux fois la même pour une série, même tirage du début à la fin", () => {
    const rows = SCIENCE_CHAPTERS.flatMap((c) => c.games.filter((g) => g.code.includes("-quete-")).map((g) => ({ c, g, name: g.code.split("-quete-")[1]! })));
    expect(Object.keys(SCI_QUESTS).filter((q) => !rows.some((r) => r.name === q))).toEqual([]);
    for (const { g } of rows) { expect(g.rules.thread, g.code).toBe(true); expect(g.rules.rounds.length).toBe(5); }
    for (const p of SCIENCE_PROGRAMMES) if (!CLOSED.has(p.level)) for (const t of p.tracks.length ? p.tracks : [undefined]) {
      const names = rows.filter((r) => r.c.level === p.level && r.c.subject === p.subject && (!t || r.c.tracks.includes(t))).map((r) => r.name);
      expect(names.length, `${p.level} ${p.subject} ${t ?? ""}`).toBeGreaterThanOrEqual(2); expect(twice(names)).toEqual([]);
    }
  });
  it("chaque combat annoncé existe", () => { expect(SCIENCE_CHAPTERS.filter((c) => c.kind === "boss").length).toBe(BOSS_KEYS.length); });
  it("chaque leçon se joue en manipulant : jamais de case à cocher ni de réponse à écrire", () => {
    for (const n of SCIENCE_NAMES) for (const d of [1, 2, 3] as const) { const s = generate(`${n}.fr.v1`, 11, d).spec; expect(isLab(s) || isBoard(s) || s.type === "ORDER", `${n} ${s.type}`).toBe(true); }
  });
  it("chaque jeu se gagne avec les bonnes réponses, à chaque niveau", () => {
    for (const g of games) {
      const rules = GameRules.parse(g.rules);
      for (const d of [1, 3] as const) {
        let st = initialState(rules, 4242 + d, d);
        for (let r = currentRound(rules, st); r; r = currentRound(rules, st)) {
          const i = generate(r.generator, r.seed, r.difficulty), v = grade(i.spec, sampleAnswer(i.spec), r.generator.includes(".en.") ? "en" : "fr");
          if (v.status !== "graded" || !v.correct) throw new Error(`${g.code} ${r.generator} : la bonne réponse est refusée`);
          st = applyRound(rules, st, { score: v.score, correct: v.correct, errorType: v.errorType }).state;
        }
        expect(st.status, g.code).toBe("WON");
      }
    }
  });
});
