/**
 * Jeux de toutes les classes (arcade) : chapitres « jeux-… », fiches méthode,
 * exercices, jeux et boss, badges et missions.
 *
 * Idempotent et respectueux de l'administration : ce qui existe déjà n'est
 * jamais réécrit. Rien n'est publié ici : tout arrive « en relecture », puis
 * `jeux:publish` le publie au nom d'un relecteur.
 */
import { randomUUID } from "node:crypto";
import { ARCADE_BADGES, ARCADE_MISSIONS, ARCADE_PREFIX, eq2Seconde, generate, isBoard, isLab, type ArcadeChapter, type ArcadeExercise } from "@p2/pedagogy";
import { ARCADE_CHAPTERS, CEP_CHAPTERS, FSLC_CHAPTERS, PHYSIQUE_CHIMIE, SECONDAIRE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { publishChapter, recordReview, type createPrisma, type ExerciseType, type Prisma } from "../src/index";

type Db = ReturnType<typeof createPrisma>;
const json = (x: unknown) => x as Prisma.InputJsonValue;

/** Type enregistré avec l'exercice. La base n'a ni « ranger » ni « placer un point » : on prend le plus proche, le correcteur, lui, lit le générateur. */
function typeOf(e: ArcadeExercise): ExerciseType {
  const i = generate(e.generator, 1, e.difficulty);
  if (i.layout || i.spec.type === "ORDER" || isBoard(i.spec) || isLab(i.spec)) return "MATCHING"; // plateaux de manipulation : le plus proche
  if (i.spec.type === "POINT") return "NUMERIC";
  return i.spec.type;
}

export type JeuxReport = { chapters: number; skills: number; lessons: number; exercises: number; games: number; skipped: string[] };

/** Physique et chimie : mêmes règles que les jeux de maths, chargées à part pour ne jamais mêler les deux lots. */
export const seedSciences = (db: Db, opts: { levels?: string[] } = {}) => seedJeux(db, { ...opts, chapters: PHYSIQUE_CHIMIE });
/** Fin du primaire : CM2 (CEP) et Class 6 (FSLC), toutes les matières. */
export const seedCep = (db: Db) => seedJeux(db, { chapters: [...CEP_CHAPTERS, ...FSLC_CHAPTERS] });

/** La carte des matières de chaque classe reçoit celles que ces chapitres enseignent et qu'elle n'a pas encore. */
export async function ensureOfferings(db: Db, chapters: readonly ArcadeChapter[], ref: (level: string) => string): Promise<void> {
  for (const key of new Set(chapters.map((c) => `${c.curriculum}/${c.level}/${c.subject}`))) {
    const [curriculum, code, matiere] = key.split("/") as [string, string, string], level = await db.academicLevel.findFirst({ where: { code, curriculum: { code: curriculum } }, select: { id: true } }), subject = await db.subject.findUnique({ where: { code: matiere }, select: { id: true } });
    if (!level) throw new Error(`Chargement : la classe ${code} est absente de la base, rien n'est chargé.`);
    if (!subject) throw new Error(`Chargement : la matière ${matiere} est absente de la base, rien n'est chargé.`);
    if (!(await db.subjectOffering.count({ where: { academicLevelId: level.id, subjectId: subject.id } }))) await db.subjectOffering.create({ data: { academicLevelId: level.id, subjectId: subject.id, sourceRef: ref(code) } });
  }
}
/** Matières du secondaire écrites en fiches. */
export async function seedSecondaire(db: Db, opts: { levels?: string[] } = {}) {
  await ensureOfferings(db, SECONDAIRE_CHAPTERS.filter((c) => !opts.levels || opts.levels.includes(c.level)), () => "minesec-programmes-etudes-secondaire");
  return seedJeux(db, { ...opts, chapters: SECONDAIRE_CHAPTERS });
}

export async function seedJeux(db: Db, opts: { levels?: string[]; chapters?: readonly ArcadeChapter[]; /** Durée laissée à chaque classe ; à allonger pour un très gros ajout. */ timeoutMs?: number } = {}): Promise<JeuxReport> {
  const report: JeuxReport = { chapters: 0, skills: 0, lessons: 0, exercises: 0, games: 0, skipped: [] };
  const wanted = (opts.chapters ?? ARCADE_CHAPTERS).filter((c) => !opts.levels || opts.levels.includes(c.level));
  const levels = await db.academicLevel.findMany({ select: { id: true, code: true, curriculum: { select: { code: true } }, tracks: { select: { track: { select: { id: true, code: true } } } } } });
  const levelOf = new Map(levels.map((l) => [`${l.curriculum.code}/${l.code}`, l]));
  const subjectOf = new Map((await db.subject.findMany({ select: { id: true, code: true } })).map((s) => [s.code, s.id]));

  const groups = new Map<string, ArcadeChapter[]>();
  for (const c of wanted) { const k = `${c.curriculum}/${c.level}`; groups.set(k, [...(groups.get(k) ?? []), c]); }

  // Une transaction par classe : une classe est complète ou absente.
  for (const [key, chapters] of groups) {
    const level = levelOf.get(key);
    if (!level) { report.skipped.push(key); continue; }
    await db.$transaction(async (tx) => {
      const rows = new Map<string, string>();
      for (const c of chapters) {
        const subjectId = subjectOf.get(c.subject);
        if (!subjectId) throw new Error(`Matière ${c.subject} absente : lancez d'abord le seed des référentiels.`);
        const where = { academicLevelId_subjectId_slug: { academicLevelId: level.id, subjectId, slug: c.slug } };
        let row = await tx.chapter.findUnique({ where, select: { id: true } });
        if (!row) {
          const trackIds = c.tracks.map((code) => {
            const t = level.tracks.find((x) => x.track.code === code);
            if (!t) throw new Error(`Série ${code} absente de ${key}.`);
            return t.track.id;
          });
          row = await tx.chapter.create({
            data: {
              academicLevelId: level.id, subjectId, slug: c.slug, title: c.title, summary: c.summary, order: c.order, status: "IN_REVIEW",
              ...(trackIds.length ? { tracks: { create: trackIds.map((trackId) => ({ trackId })) } } : {}),
            },
            select: { id: true },
          });
          report.chapters++;
        }
        rows.set(c.slug, row.id);
      }
      const ids = [...rows.values()];

      const skills = chapters.flatMap((c) => c.skills.map((s) => ({ id: randomUUID(), chapterId: rows.get(c.slug)!, code: s.code, name: s.name, order: s.order })));
      report.skills += (await tx.skill.createMany({ data: skills, skipDuplicates: true })).count;
      const skillId = new Map((await tx.skill.findMany({ where: { code: { in: skills.map((s) => s.code) } }, select: { id: true, code: true } })).map((s) => [s.code, s.id]));

      const lessons = chapters.flatMap((c) => c.lessons.map((l) => ({
        id: randomUUID(), chapterId: rows.get(c.slug)!, skillId: skillId.get(l.skill)!, slug: l.slug, title: l.title, order: l.order,
        explanation: json(l.explanation), workedExample: json(l.workedExample), status: "IN_REVIEW" as const,
      })));
      report.lessons += (await tx.lesson.createMany({ data: lessons, skipDuplicates: true })).count;
      const lessonId = new Map((await tx.lesson.findMany({ where: { chapterId: { in: ids } }, select: { id: true, chapterId: true, slug: true } })).map((l) => [`${l.chapterId}/${l.slug}`, l.id]));

      const seen = new Set((await tx.exercise.findMany({ where: { chapterId: { in: ids } }, select: { chapterId: true, lessonId: true, generator: true, difficulty: true } })).flatMap((e) => [`${e.chapterId}/${e.generator}/${e.difficulty}`, `${e.lessonId}/${e.generator}/${e.difficulty}`]));
      const exercises: Prisma.ExerciseCreateManyInput[] = [];
      // Un type de question vit une fois par chapitre, sauf s'il sert plusieurs leçons du chapitre : chaque leçon a alors le sien.
      const add = (chapterId: string, lesson: string | null, e: ArcadeExercise, shared = false) => {
        const inChapter = `${chapterId}/${e.generator}/${e.difficulty}`, k = shared ? `${lesson}/${e.generator}/${e.difficulty}` : inChapter;
        if (seen.has(k)) return;
        seen.add(k); seen.add(inChapter);
        exercises.push({
          chapterId, lessonId: lesson, skillId: skillId.get(e.skill)!, type: typeOf(e), difficulty: e.difficulty, generator: e.generator, status: "IN_REVIEW", offlineAllowed: lesson !== null,
          statement: { kind: "generated", generator: e.generator }, answerSpec: { kind: "generated" }, solution: { kind: "generated" }, hints: [],
        });
      };
      for (const c of chapters) {
        const id = rows.get(c.slug)!;
        const uses = new Map<string, number>();
        for (const l of c.lessons) for (const g of new Set(l.exercises.map((e) => e.generator))) uses.set(g, (uses.get(g) ?? 0) + 1);
        for (const l of c.lessons) for (const e of l.exercises) add(id, lessonId.get(`${id}/${l.slug}`) ?? null, e, uses.get(e.generator)! > 1);
        for (const e of c.pool) add(id, null, e);
      }
      report.exercises += (await tx.exercise.createMany({ data: exercises })).count;

      const have = new Set((await tx.game.findMany({ where: { code: { in: chapters.flatMap((c) => c.games.map((g) => g.code)) } }, select: { code: true } })).map((g) => g.code));
      // Date de création décalée d'une milliseconde : garde l'ordre des jeux du chapitre.
      const t0 = Date.now();
      const games = chapters.flatMap((c) => c.games.map((g) => ({ g, chapterId: rows.get(c.slug)! }))).filter((x) => !have.has(x.g.code)).map((x, i) => ({ ...x, id: randomUUID(), createdAt: new Date(t0 + i) }));
      await tx.game.createMany({
        data: games.map(({ id, chapterId, g, createdAt }) => ({
          id, chapterId, code: g.code, name: g.name, mechanic: g.rules.mechanic, rules: json(g.rules), status: "IN_REVIEW" as const, createdAt,
          // le boss s'ouvre quand la moitié des jeux de la classe est gagnée (le quart au CM2, où ils sont très nombreux)
          config: json({ pitch: g.pitch, unlockAfter: [], scene: g.scene, ...(g.boss ? { unlockShare: g.boss.share ?? 0.5 } : {}) }),
        })),
      });
      await tx.bossBattle.createMany({
        data: games.flatMap(({ id, g }) => (g.boss && g.rules.boss ? [{ gameId: id, name: g.boss.name, maxHp: g.rules.boss.maxHp, playerHp: g.rules.lives, phases: json(g.boss.phases), rewardXp: g.boss.rewardXp }] : [])),
      });
      report.games += games.length;
    }, { timeout: opts.timeoutMs ?? 60_000, maxWait: 10_000 });
  }

  for (const b of ARCADE_BADGES) {
    await db.badge.upsert({ where: { code: b.code }, create: { code: b.code, name: b.name, description: b.description, iconKey: b.iconKey, isTrophy: b.isTrophy, tier: b.tier, criteria: json(b.criteria) }, update: {} });
  }
  for (const m of ARCADE_MISSIONS) {
    await db.mission.upsert({ where: { code: m.code }, create: { code: m.code, kind: m.kind, title: m.title, criteria: json(m.criteria), rewardXp: m.rewardXp, status: "IN_REVIEW" }, update: {} });
  }
  await fixChapterTrophies(db);
  return report;
}

/**
 * « Chapitre bouclé » et « Maître des équations » comptaient les leçons et les
 * compétences de tous les chapitres. On les limite à leur chapitre, sauf si
 * l'administration a déjà changé leur règle.
 */
async function fixChapterTrophies(db: Db) {
  for (const code of ["TROPHEE_CHAPITRE", "TROPHEE_MAITRE"]) {
    const def = eq2Seconde.BADGES.find((b) => b.code === code)!, row = await db.badge.findUnique({ where: { code }, select: { criteria: true } });
    const c = row?.criteria as { type?: string; count?: number; chapter?: string } | undefined;
    if (c && c.type === def.criteria.type && c.count === 7 && !c.chapter) await db.badge.update({ where: { code }, data: { criteria: json(def.criteria) } });
  }
}

/** Approuve et publie les chapitres de jeux encore en relecture, puis ouvre les missions liées. */
export async function publishJeux(db: Db, reviewerUserId: string, opts: { levels?: string[]; comment?: string } = {}): Promise<{ published: number; total: number }> {
  const mine = { slug: { startsWith: ARCADE_PREFIX } };
  const todo = await db.chapter.findMany({
    where: { ...mine, status: "IN_REVIEW", ...(opts.levels ? { academicLevel: { code: { in: opts.levels } } } : {}) },
    select: { id: true }, orderBy: [{ academicLevelId: "asc" }, { order: "asc" }],
  });
  for (const c of todo) {
    await recordReview(db, { chapterId: c.id, reviewerUserId, decision: "APPROVED", ...(opts.comment ? { comment: opts.comment } : {}) });
    await publishChapter(db, c.id);
  }
  const total = await db.chapter.count({ where: { ...mine, status: "PUBLISHED" } });
  if (total > 0) await db.mission.updateMany({ where: { code: { in: ARCADE_MISSIONS.map((m) => m.code) }, status: "IN_REVIEW" }, data: { status: "PUBLISHED" } });
  return { published: todo.length, total };
}
