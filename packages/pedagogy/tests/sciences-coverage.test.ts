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
import { NOTION_NAMES, SCIENCE_NAMES, SCI_QUESTS, casOf, isCep, isNewQuest, premieresOf, type ScienceName } from "../src/arcade/sciences";
import { BOSS_KEYS } from "../src/arcade/sciences/boss";
import { sampleAnswer } from "./sample-answer";
import { breathe } from "./sciences-suite";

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

/**
 * Le deuxième envoi (cas/suite-*.ts, quetes/*-suite.ts) est-il écrit ? À passer à `true` une fois tous les lots réunis :
 * les seuils montent alors au double du premier envoi, et ils valent pour toutes les classes (elles sont toutes ouvertes).
 */
const SUITE_ECRITE = true;
/** Classes sans quête, et avec des leçons sans situation, tant que la suite n'est pas là. */
const A_COMPLETER = new Set(SUITE_ECRITE ? [] : ["CAP", "BT", "BTS_1", "BTS_2", "CONCOURS_BAC"]);
/** Genre d'un jeu, dans l'ordre où il est venu sur le site : base, situations, quêtes, puis la suite, puis les nouvelles quêtes. */
const kindOf = (code: string) => { if (/-blanche-\d+$/.test(code)) return 5; const q = code.split("-quete-")[1]; return q ? (isNewQuest(q) ? 4 : 2) : /-(cas-[23]|controle)$/.test(code) || LATE_CAS.has(code) ? 3 : code.endsWith("-cas") ? 1 : 0; };
/** Quelques leçons n'avaient aucune scène au premier envoi : leur jeu « en situation » arrive avec la suite. */
const LATE_CAS = new Set(SCIENCE_CHAPTERS.flatMap((c) => c.games.filter((g) => g.code.endsWith("-cas") && !g.rules.rounds.some((r) => { const m = /^cas-(.+)-(\d+)\./.exec(r.generator); return m && Number(m[2]) <= premieresOf(m[1] as ScienceName); })).map((g) => g.code)));
/** Jeux en ligne avant la suite, par classe et par matière (version 337c949 du 25 décembre 2026). */
const EN_LIGNE_AVANT: Record<string, number> = {
  "QUATRIEME PCT": 62, "TROISIEME PCT": 91, "SECONDE PHYSICS": 72, "SECONDE CHEMISTRY": 48, "PREMIERE PHYSICS": 138, "PREMIERE CHEMISTRY": 62, "TERMINALE PHYSICS": 192, "TERMINALE CHEMISTRY": 99,
  "FORM_1 PHYSICS": 99, "FORM_1 CHEMISTRY": 73, "FORM_2 PHYSICS": 74, "FORM_2 CHEMISTRY": 51, "FORM_3 PHYSICS": 155, "FORM_3 CHEMISTRY": 92, "FORM_4 PHYSICS": 133, "FORM_4 CHEMISTRY": 82, "FORM_5 PHYSICS": 127, "FORM_5 CHEMISTRY": 109,
  "LOWER_SIXTH PHYSICS": 120, "LOWER_SIXTH CHEMISTRY": 138, "UPPER_SIXTH PHYSICS": 231, "UPPER_SIXTH CHEMISTRY": 114,
  "CAP PHYSICS": 27, "CAP CHEMISTRY": 27, "BT CHEMISTRY": 2, "BTS_1 PHYSICS": 47, "BTS_1 CHEMISTRY": 82, "BTS_2 PHYSICS": 24, "CONCOURS_BAC PHYSICS": 25, "CONCOURS_BAC CHEMISTRY": 19,
};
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
  it("chaque leçon a son jeu en situation, avec au moins trois vraies situations", () => {
    const poor = SCIENCE_PROGRAMMES.filter((c) => !A_COMPLETER.has(c.level)).flatMap((c) => c.chapters.flatMap((h) => h.lessons.filter((l) => new Set(l.gens.flatMap(casOf)).size < (SUITE_ECRITE && l.gens.some(premieresOf) ? 6 : 3)).map((l) => `${c.level} ${c.subject} ${l.title}`)));
    expect(poor).toEqual([]);
    for (const c of SCIENCE_CHAPTERS) if (!A_COMPLETER.has(c.level)) expect(c.games.filter((g) => g.code.endsWith("-cas")).length, c.slug).toBe(c.lessons.length);
  });
  it("le deuxième envoi double le premier : scènes, quêtes et jeux", () => {
    // le CM2 (préparation au CEP) est venu après : il a son propre essai, cep.test.ts
    const notions = NOTION_NAMES.filter((n) => !isCep(n)), games = SCIENCE_CHAPTERS.filter((c) => c.level !== "CM2" && c.level !== "CLASS_6").flatMap((c) => c.games);
    const first = notions.reduce((t, n) => t + premieresOf(n), 0), scenes = notions.reduce((t, n) => t + casOf(n).length, 0), quests = Object.keys(SCI_QUESTS).filter((q) => !q.startsWith("cep"));
    expect(first).toBe(1280); expect(scenes).toBeGreaterThanOrEqual(SUITE_ECRITE ? 2 * first : first);
    expect(quests.length).toBeGreaterThanOrEqual(SUITE_ECRITE ? 48 : 24);
    // 2 615 jeux étaient en ligne avant la suite : ils y sont toujours, et leur nombre double.
    expect(games.filter((g) => kindOf(g.code) < 3).length).toBeGreaterThanOrEqual(2615); expect(games.length).toBeGreaterThanOrEqual(SUITE_ECRITE ? 5230 : 3900);
  });
  it("chaque classe et chaque matière ont au moins deux fois les jeux qu'elles avaient en ligne", () => {
    const now = new Map<string, number>(); for (const c of SCIENCE_CHAPTERS) if (c.level !== "CM2" && c.level !== "CLASS_6") now.set(`${c.level} ${c.subject}`, (now.get(`${c.level} ${c.subject}`) ?? 0) + c.games.length);
    expect(Object.values(EN_LIGNE_AVANT).reduce((a, b) => a + b, 0)).toBe(2615);
    expect([...now].filter(([k, n]) => n < 2 * (EN_LIGNE_AVANT[k] ?? Infinity)).map(([k, n]) => `${k} : ${n} jeux pour ${EN_LIGNE_AVANT[k]}`)).toEqual([]);
  });
  it("chaque leçon a son contrôle, qui revient sur les leçons d'avant ; jamais deux jeux de situations avec les mêmes scènes", () => {
    for (const c of SCIENCE_CHAPTERS) {
      const tests = c.games.filter((g) => g.code.endsWith("-controle")); expect(tests.length, c.slug).toBe(c.lessons.length);
      for (const [k, g] of tests.entries()) {
        expect(g.rules.rounds.length, g.code).toBeGreaterThanOrEqual(5);
        const own = new Set<string>(c.lessons[k]!.exercises.map((e) => e.generator)), before = new Set<string>(c.lessons.slice(0, k).flatMap((l) => l.exercises.map((e) => e.generator)));
        expect(g.rules.rounds.filter((r) => own.has(r.generator)).length, g.code).toBeGreaterThanOrEqual(Math.min(2, own.size));
        if ([...before].some((x) => !own.has(x))) expect(g.rules.rounds.some((r) => before.has(r.generator) && !own.has(r.generator)), g.code).toBe(true);
      }
      const seen = new Map<string, string>();
      for (const g of c.games.filter((g) => /-cas(-\d)?$/.test(g.code))) { const key = `${g.code.replace(/-cas(-\d)?$/, "")} ${g.rules.rounds.map((r) => r.generator).sort().join()}`; expect(seen.get(key), g.code).toBeUndefined(); seen.set(key, g.code); }
    }
  });
  it("les jeux déjà en ligne gardent leur code et leur place : les nouveaux viennent toujours après", () => {
    for (const c of SCIENCE_CHAPTERS) { const kind = c.games.map((g) => kindOf(g.code)); expect(kind, c.slug).toEqual([...kind].sort()); }
  });
  it("une page de chapitre reste rangée : huit leçons au plus, cinq jeux par leçon, huit quêtes au plus", () => {
    expect(SCIENCE_CHAPTERS.filter((c) => c.lessons.length > 8 || c.games.filter((g) => !/-quete-|-blanche-/.test(g.code)).length > 5 * Math.max(1, c.lessons.length) || c.games.filter((g) => g.code.includes("-quete-")).length > 8).map((c) => `${c.level}/${c.slug} ${c.lessons.length} ${c.games.length}`)).toEqual([]);
  });
  it("quêtes : au moins deux par classe et par matière, jamais deux fois la même pour une série, même tirage du début à la fin", () => {
    const rows = SCIENCE_CHAPTERS.flatMap((c) => c.games.filter((g) => g.code.includes("-quete-")).map((g) => ({ c, g, name: g.code.split("-quete-")[1]! })));
    expect(Object.keys(SCI_QUESTS).filter((q) => !rows.some((r) => r.name === q))).toEqual([]);
    for (const { g } of rows) { expect(g.rules.thread, g.code).toBe(true); expect(g.rules.rounds.length).toBe(5); }
    for (const p of SCIENCE_PROGRAMMES) if (!A_COMPLETER.has(p.level) && !(["CM2", "CLASS_6"].includes(p.level) && !["MATH", "SCIENCES"].includes(p.subject))) /* pas de quête à étapes en lettres */ for (const t of p.tracks.length ? p.tracks : [undefined]) {
      const names = rows.filter((r) => r.c.level === p.level && r.c.subject === p.subject && (!t || r.c.tracks.includes(t))).map((r) => r.name);
      expect(names.length, `${p.level} ${p.subject} ${t ?? ""}`).toBeGreaterThanOrEqual(2); expect(twice(names)).toEqual([]);
    }
  });
  it("chaque combat annoncé existe", () => { expect(SCIENCE_CHAPTERS.filter((c) => c.kind === "boss").length).toBe(BOSS_KEYS.length); });
  it("chaque leçon se joue en manipulant : jamais de case à cocher ni de réponse à écrire", () => {
    for (const n of SCIENCE_NAMES) for (const d of [1, 2, 3] as const) { const s = generate(`${n}.fr.v1`, 11, d).spec; expect(isLab(s) || isBoard(s) || s.type === "ORDER", `${n} ${s.type}`).toBe(true); }
  });
  it("chaque jeu se gagne avec les bonnes réponses, à chaque niveau", async () => {
    for (const [i, g] of games.entries()) {
      if (i % 200 === 0) await breathe(); // laisse le lanceur d'essais répondre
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
  }, 120_000); // des milliers de jeux joués en entier, deux fois
});
