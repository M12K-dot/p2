import { plainPitch } from "@/lib/pitch";
import "server-only";
import {
  ARCADE_PREFIX, GameRules, baseOfKey, difficultyFor, emptyState, isExtraChapter, isMemoChapter, localeOfGenerator, maxLevel, openLevel, starsOf,
  type AdaptiveRules, type Difficulty, type SkillState,
} from "@p2/pedagogy";
import type { Tx } from "@p2/db";
import { asUser } from "../db";
import { homeOf, revisionTypeOf } from "@/lib/arena-view";
import { BOSS_PLACE, revisionPlace } from "@/lib/game-places";
import { LearningError, forStudent, loadRules, toState } from "../learning/service";

/**
 * Jeux ouverts à un élève : ceux des chapitres publiés de sa classe et de sa
 * série, avec ses étoiles et ses verrous. Toutes les pages et l'ouverture
 * d'une partie passent par ici, pour qu'un jeu d'une autre classe reste
 * introuvable partout.
 */

export type Lang = "fr" | "en";
/** Matières dont le boss ne dépend que de leurs propres jeux. */
const SCIENCES = new Set(["PHYSICS", "CHEMISTRY", "PCT", "SCIENCES", "LANGUE_FRANCAISE", "HISTORY", "GEOGRAPHY", "ECM", "ANGLAIS", "ICT", "EDUCATION_ARTISTIQUE", "EPS", "CULTURES_NATIONALES", "ENGLISH_LANGUAGE", "FRENCH", "CITIZENSHIP", "SVTEEHB", "COMPUTER_SCIENCE", "PHILOSOPHY", "LITTERATURE", "BIOLOGY", "ECONOMICS", "LITERATURE_ENGLISH", "ACCOUNTING", "COMMERCE", "GEOLOGY", "RELIGIOUS_STUDIES", "LOGIC", "FOOD_NUTRITION", "HUMAN_BIOLOGY"]);
type GameConfig = { pitch: string; unlockAfter: string[]; scene: string; /** Part des jeux de la classe à gagner avant ce boss. */ unlockShare: number | null };
export const configOf = (c: unknown): GameConfig => {
  const o = (c ?? {}) as Partial<GameConfig>;
  const share = Number(o.unlockShare);
  return {
    pitch: plainPitch(String(o.pitch ?? "")).replace(/ (?=[:;!?])/g, "\u00a0"), unlockAfter: Array.isArray(o.unlockAfter) ? o.unlockAfter.map(String) : [], scene: String(o.scene ?? "portes"),
    unlockShare: o.unlockShare != null && share > 0 && share <= 1 ? share : null,
  };
};
/** Langue d'un jeu : celle de ses questions. */
export const langOf = (rules: GameRules): Lang => localeOfGenerator(rules.rounds[0]!.generator);
export const isClassBoss = (chapterSlug: string, cfg: GameConfig) => chapterSlug.startsWith(ARCADE_PREFIX) && cfg.unlockShare !== null;

export type GameCard = {
  code: string; name: string; pitch: string; mechanic: string; scene: string; boss: boolean; lang: Lang;
  unlocked: boolean; lockReason: string | null; wins: number; plays: number; bestAccuracy: number | null; inProgress: boolean;
  /** Étoiles gagnées, étoiles possibles, plus haut niveau ouvert, niveau conseillé et pourquoi. */
  stars: 0 | Difficulty; maxStars: Difficulty; openLevel: Difficulty; suggested: Difficulty; suggestedReason: string;
  /** Avancement vers l'ouverture d'un boss de classe. */
  gate: { won: number; needed: number } | null;
  /** Jeu de révision (cartes, étapes, calcul malin) : la leçon qu'il travaille à elle seule, sinon null. */
  home: string | null;
  /** Où ce jeu est rangé, et donc où ramener l'élève après la partie. Voir lib/game-places. */
  place: string;
};
export type ArenaChapter = {
  id: string; slug: string; title: string; summary: string | null; subject: { code: string; name: string; nameEn: string | null };
  classBoss: boolean;
  /** « memo » : cartes mémo ; « extra » : méthode et calcul malin ; « lesson » : chapitre du programme. */
  kind: "lesson" | "memo" | "extra"; lessons: number; lessonsDone: number; games: GameCard[];
  /** Les fiches du chapitre, dans l'ordre du programme. */
  parts: { slug: string; title: string }[];
};
export type Arena = { levelName: string | null; trackCode: string | null; lang: Lang; chapters: ArenaChapter[]; bosses: ArenaChapter[]; stars: number; maxStars: number; won: number; total: number };

type Row = { game_id: string; lvl: number; won: number; done: number; best: number | null; live: boolean };

/** Historique par jeu et par niveau. `state` est écrit par le serveur seul. */
async function history(tx: Tx, userId: string, gameIds: string[]): Promise<Row[]> {
  if (!gameIds.length) return [];
  return tx.$queryRaw<Row[]>`
    SELECT game_id, COALESCE((state->'game'->>'baseDifficulty')::int, 1) AS lvl,
           count(*) FILTER (WHERE status = 'WON')::int AS won,
           count(*) FILTER (WHERE status IN ('WON','LOST'))::int AS done,
           max(accuracy) FILTER (WHERE status IN ('WON','LOST'))::float8 AS best,
           bool_or(status = 'IN_PROGRESS') AS live
    FROM game_sessions WHERE student_id = ${userId}::uuid AND game_id = ANY(${gameIds}::uuid[])
    GROUP BY 1, 2`;
}

/** Niveau conseillé : celui de la compétence la plus fragile parmi celles que le jeu fait travailler. */
function suggest(skills: { name: string; state: SkillState }[], rules: AdaptiveRules, lang: Lang): { d: Difficulty; reason: string } {
  const weakest = skills.map((s) => ({ d: difficultyFor(s.state, rules, lang).difficulty, m: s.state.mastery, name: s.name })).sort((a, b) => a.d - b.d || a.m - b.m)[0];
  if (!weakest) return { d: 1, reason: lang === "en" ? "Level 1 to start with." : "Niveau 1 pour commencer." };
  return {
    d: weakest.d,
    reason: lang === "en" ? `Level ${weakest.d}: set to your weakest skill here ("${weakest.name}").` : `Niveau ${weakest.d} : réglé sur ta compétence la plus fragile ici (« ${weakest.name} »).`,
  };
}

export async function arena(userId: string): Promise<Arena> {
  const adaptive = await loadRules();
  const data = await asUser(userId, async (tx) => {
    const student = await tx.student.findUnique({
      where: { userId },
      select: { academicLevelId: true, trackId: true, track: { select: { code: true } }, academicLevel: { select: { name: true } } },
    });
    if (!student) throw new LearningError(403, "Réservé aux élèves.");
    if (!student.academicLevelId) return null;
    const chapters = await tx.chapter.findMany({
      where: { status: "PUBLISHED", ...forStudent(student), games: { some: { status: "PUBLISHED" } } },
      orderBy: [{ order: "asc" }, { slug: "asc" }],
      select: {
        id: true, slug: true, title: true, summary: true, subject: { select: { code: true, name: true, nameEn: true } },
        lessons: { where: { status: "PUBLISHED" }, orderBy: [{ order: "asc" }, { slug: "asc" }], select: { id: true, slug: true, title: true } },
        games: { where: { status: "PUBLISHED" }, orderBy: [{ createdAt: "asc" }, { code: "asc" }], select: { id: true, code: true, name: true, mechanic: true, rules: true, config: true, createdAt: true, bossBattle: { select: { id: true } } } },
      },
    });
    const chapterIds = chapters.map((c) => c.id);
    // requêtes en série : une transaction n'a qu'une connexion
    const hist = await history(tx, userId, chapters.flatMap((c) => c.games.map((g) => g.id)));
    const done = new Set((await tx.lessonProgress.findMany({ where: { studentId: userId, status: "COMPLETED", lesson: { chapterId: { in: chapterIds } } }, select: { lessonId: true } })).map((l) => l.lessonId));
    // Une ligne par type d'exercice et par chapitre, triée par la base : une classe de sciences en a des milliers, un par niveau et par situation.
    const exercises = (!chapterIds.length ? [] : await tx.$queryRaw<{ chapterId: string; generator: string; id: string; name: string }[]>`
      SELECT DISTINCT ON (x.chapter_id, x.generator) x.chapter_id AS "chapterId", x.generator, s.id, s.name
      FROM exercises x JOIN skills s ON s.id = x.skill_id
      WHERE x.chapter_id = ANY(${chapterIds}::uuid[]) AND x.status = 'PUBLISHED' AND x.generator IS NOT NULL
      ORDER BY x.chapter_id, x.generator, x.created_at, x.id`).map(({ id, name, ...e }) => ({ ...e, skill: { id, name } }));
    const progress = await tx.learningProgress.findMany({ where: { studentId: userId, skillId: { in: [...new Set(exercises.map((e) => e.skill.id))] } } });
    return { student, chapters, hist, done, exercises, progress };
  });
  if (!data) return { levelName: null, trackCode: null, lang: "fr", chapters: [], bosses: [], stars: 0, maxStars: 0, won: 0, total: 0 };

  const stateOf = new Map(data.progress.map((p) => [p.skillId, toState(p)]));
  const skillOf = new Map(data.exercises.map((e) => [`${e.chapterId}/${e.generator}`, e.skill]));
  // Compétences travaillées, pour rattacher un jeu de révision à sa leçon.
  const basesOf = (keys: (string | null)[]) => new Set(keys.flatMap((k) => (k && baseOfKey(k)) || []));
  const lessonSkills = data.chapters.filter((c) => !isExtraChapter(c.slug) && !c.games.some((g) => isClassBoss(c.slug, configOf(g.config))))
    .map((c) => ({ slug: c.slug, subject: c.subject.code, skills: basesOf(data.exercises.filter((e) => e.chapterId === c.id).map((e) => e.generator)) }));
  const all: ArenaChapter[] = data.chapters.map((c) => {
    const titles = new Map(c.lessons.map((l) => [l.slug, l]));
    let classBoss = false;
    const games = c.games.flatMap((g): GameCard[] => {
      const parsed = GameRules.safeParse(g.rules);
      if (!parsed.success) return []; // jeu en cours de correction par l'équipe
      const rules = parsed.data, cfg = configOf(g.config), lang = langOf(rules), en = lang === "en";
      if (isClassBoss(c.slug, cfg)) classBoss = true;
      const mine = data.hist.filter((h) => h.game_id === g.id);
      const stars = starsOf(rules, mine.filter((h) => h.won > 0).map((h) => h.lvl));
      const skills = new Map([...rules.rounds, ...(rules.boss?.extraRounds ?? [])].flatMap((r) => { const s = skillOf.get(`${c.id}/${r.generator}`); return s ? [[s.id, s] as const] : []; }));
      const s = suggest([...skills.values()].map((k) => ({ name: k.name, state: stateOf.get(k.id) ?? emptyState() })), adaptive, lang);
      const missing = cfg.unlockAfter.filter((slug) => { const l = titles.get(slug); return !l || !data.done.has(l.id); });
      const plays = mine.reduce((n, h) => n + h.done, 0);
      const open = openLevel(rules, stars, s.d);
      const extra = isExtraChapter(c.slug), home = extra ? homeOf(basesOf(rules.rounds.map((r) => r.generator)), lessonSkills.filter((l) => l.subject === c.subject.code)) : null;
      return [{
        code: g.code, name: g.name, pitch: cfg.pitch, mechanic: g.mechanic, scene: cfg.scene, boss: !!g.bossBattle, lang,
        unlocked: missing.length === 0,
        lockReason: missing.length ? (en ? `Complete first: ${missing.map((x) => `"${titles.get(x)?.title ?? x}"`).join(", ")}.` : `Termine d'abord : ${missing.map((x) => `« ${titles.get(x)?.title ?? x} »`).join(", ")}.`) : null,
        wins: mine.reduce((n, h) => n + h.won, 0), plays, bestAccuracy: plays ? Math.max(...mine.map((h) => h.best ?? 0)) : null, inProgress: mine.some((h) => h.live),
        stars, maxStars: maxLevel(rules), openLevel: open, suggested: Math.min(s.d, open) as Difficulty, suggestedReason: s.reason, gate: null,
        home, place: isClassBoss(c.slug, cfg) ? BOSS_PLACE : !extra ? c.slug : home ?? revisionPlace(revisionTypeOf(cfg.scene), c.subject.code),
      }];
    });
    games.sort((a, b) => Number(a.boss) - Number(b.boss)); // le boss en dernier
    return { id: c.id, slug: c.slug, title: c.title, summary: c.summary, subject: c.subject, classBoss, kind: isMemoChapter(c.slug) ? "memo" as const : isExtraChapter(c.slug) ? "extra" as const : "lesson" as const, lessons: c.lessons.length, lessonsDone: c.lessons.filter((l) => data.done.has(l.id)).length, games, parts: c.lessons.map(({ slug, title }) => ({ slug, title })) };
  });

  // Boss de classe : il s'ouvre quand l'élève a gagné assez de jeux différents de sa classe.
  const regular = all.filter((c) => !c.classBoss), bosses = all.filter((c) => c.classBoss);
  // Physique, chimie, PCT et sciences du primaire : chaque matière a son boss, qui ne compte que ses propres jeux. Les boss de maths ne comptent pas ceux des sciences.
  const side = (subject: string) => (SCIENCES.has(subject) ? subject : "AUTRES");
  // Les cartes mémo et les défis comptent comme des victoires, mais ne relèvent pas la barre : le boss ne s'éloigne jamais quand on ajoute des jeux.
  // Seuls comptent les jeux de leçon arrivés avec le boss : un jeu ajouté plus tard à la classe ne recule pas la barre.
  const bornOf = new Map(data.chapters.flatMap((c) => c.games.map((g) => [g.code, g.createdAt.getTime()] as const)));
  const lessonGames = regular.filter((c) => c.slug.startsWith(ARCADE_PREFIX) && c.kind === "lesson").flatMap((c) => c.games.map((g) => ({ code: g.code, side: side(c.subject.code) })));
  const shareOf = new Map(data.chapters.flatMap((c) => c.games.map((g) => [g.code, configOf(g.config).unlockShare] as const)));
  for (const [g, mine] of bosses.flatMap((b) => b.games.map((x) => [x, side(b.subject.code)] as const))) {
    const won = regular.filter((c) => c.slug.startsWith(ARCADE_PREFIX) && side(c.subject.code) === mine).flatMap((c) => c.games).filter((x) => x.wins > 0).length;
    const born = (bornOf.get(g.code) ?? Infinity) + 10 * 60_000, programme = lessonGames.filter((x) => x.side === mine && (bornOf.get(x.code) ?? 0) <= born).length;
    const needed = Math.ceil(programme * (shareOf.get(g.code) ?? 0));
    g.gate = { won: Math.min(won, needed), needed };
    if (won < needed) {
      const left = needed - won;
      g.unlocked = false;
      g.lockReason = g.lang === "en" ? `Win ${left} more game${left > 1 ? "s" : ""} ${mine === "AUTRES" ? "in your class" : "in this subject"} to face this boss.` : `Gagne encore ${left} jeu${left > 1 ? "x" : ""} ${mine === "AUTRES" ? "de ta classe" : "de cette matière"} pour affronter ce boss.`;
    }
  }
  const everything = all.flatMap((c) => c.games);
  return {
    levelName: data.student.academicLevel?.name ?? null, trackCode: data.student.track?.code ?? null,
    lang: everything[0]?.lang ?? "fr",
    chapters: regular, bosses,
    stars: everything.reduce((n, g) => n + g.stars, 0), maxStars: everything.reduce((n, g) => n + g.maxStars, 0),
    won: everything.filter((g) => g.wins > 0).length, total: everything.length,
  };
}

/** Le jeu demandé, seulement s'il fait partie de ceux de l'élève (sinon null). */
export async function cardFor(userId: string, code: string): Promise<GameCard | null> {
  const a = await arena(userId);
  return [...a.chapters, ...a.bosses].flatMap((c) => c.games).find((g) => g.code === code) ?? null;
}
