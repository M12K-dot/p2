/**
 * Contenu du chapitre « Équations du second degré » (Seconde).
 * Idempotent et respectueux de l'administration : un élément déjà présent
 * n'est jamais réécrit, pour ne pas écraser une correction faite depuis l'admin.
 */
import { DEFAULT_REWARD_RULES, DEFAULT_RULES, GENERATORS, StaticExercise, eq2Seconde, type ChapterGeneratorKey } from "@p2/pedagogy";
import { publishChapter, recordReview, type createPrisma, type ExerciseType } from "../src/index";

type Db = ReturnType<typeof createPrisma>;

const TYPE_OF: Record<ChapterGeneratorKey, ExerciseType> = {
  "reconnaitre.v1": "MULTIPLE_CHOICE",
  "coefficients.v1": "COEFFICIENTS",
  "discriminant.v1": "NUMERIC",
  "nombre-solutions.v1": "NUMERIC",
  "racines.v1": "ROOT_SET",
  "probleme.v1": "NUMERIC",
  "complexe.v1": "MULTI_STEP",
  "erreur.v1": "MULTIPLE_CHOICE",
  "paires.v1": "MULTI_STEP",
  "formule.v1": "MULTI_STEP",
};
const SPEC_TYPE: Record<string, ExerciseType> = {
  NUMERIC: "NUMERIC", ROOT_SET: "ROOT_SET", COEFFICIENTS: "COEFFICIENTS", MULTIPLE_CHOICE: "MULTIPLE_CHOICE", EXPRESSION: "EXPRESSION", MULTI_STEP: "MULTI_STEP",
};

/**
 * `approveAs` : identifiant d'un relecteur (rôle REVIEWER) qui approuve le
 * chapitre et le publie. Sans relecteur, le chapitre reste « en relecture » :
 * aucun contenu n'est publié sans relecture (règle imposée aussi par la base).
 */
export async function seedEq2(db: Db, opts: { approveAs?: string } = {}): Promise<string> {
  const { CHAPTER, SKILLS, LESSONS, DIAGNOSTIC } = eq2Seconde;
  const level = await db.academicLevel.findFirstOrThrow({ where: { code: "SECONDE", curriculum: { code: "CM-FR" } } });
  const subject = await db.subject.findUniqueOrThrow({ where: { code: "MATH" } });
  const now = new Date();

  const chapter = await db.chapter.upsert({
    where: { academicLevelId_subjectId_slug: { academicLevelId: level.id, subjectId: subject.id, slug: CHAPTER.slug } },
    create: { academicLevelId: level.id, subjectId: subject.id, slug: CHAPTER.slug, title: CHAPTER.title, summary: CHAPTER.summary, order: CHAPTER.order, status: "IN_REVIEW" },
    update: {},
  });

  const skillId = new Map<string, string>();
  for (const s of SKILLS) {
    const row = await db.skill.upsert({
      where: { code: s.code },
      create: { chapterId: chapter.id, code: s.code, name: s.name, description: s.description, order: s.order },
      update: {},
    });
    skillId.set(s.code, row.id);
  }
  for (const s of SKILLS) for (const p of s.prerequisites) {
    await db.skillPrerequisite.upsert({
      where: { skillId_requiresId: { skillId: skillId.get(s.code)!, requiresId: skillId.get(p)! } },
      create: { skillId: skillId.get(s.code)!, requiresId: skillId.get(p)! },
      update: {},
    });
  }

  let exercisesCreated = 0;
  for (const l of LESSONS) {
    const lesson = await db.lesson.upsert({
      where: { chapterId_slug: { chapterId: chapter.id, slug: l.slug } },
      create: { chapterId: chapter.id, skillId: skillId.get(l.skill)!, slug: l.slug, title: l.title, order: l.order, explanation: l.explanation, workedExample: l.workedExample, status: "IN_REVIEW" },
      update: {},
    });
    for (const d of l.difficulties) {
      const exists = await db.exercise.findFirst({ where: { lessonId: lesson.id, generator: l.generator, difficulty: d } });
      if (exists) continue;
      await db.exercise.create({
        data: {
          chapterId: chapter.id, lessonId: lesson.id, skillId: skillId.get(GENERATORS[l.generator].skill)!,
          type: TYPE_OF[l.generator], difficulty: d, generator: l.generator, status: "IN_REVIEW", offlineAllowed: true,
          statement: { kind: "generated", generator: l.generator }, answerSpec: { kind: "generated" }, solution: { kind: "generated" }, hints: [],
        },
      });
      exercisesCreated++;
    }
  }

  const title = "Diagnostic — Équations du second degré";
  let test = await db.diagnosticTest.findFirst({ where: { chapterId: chapter.id, title } });
  if (!test) {
    test = await db.$transaction(async (tx) => {
      const t = await tx.diagnosticTest.create({ data: { chapterId: chapter.id, title, status: "IN_REVIEW" } });
      for (const [i, item] of DIAGNOSTIC.entries()) {
        const ex = StaticExercise.parse(item.exercise);
        const row = await tx.exercise.create({
          data: {
            chapterId: chapter.id, skillId: skillId.get(item.skill)!, type: SPEC_TYPE[ex.answerSpec.type]!, difficulty: item.difficulty,
            status: "IN_REVIEW", statement: ex.statement, answerSpec: ex.answerSpec, solution: ex.solution, hints: ex.hints,
          },
        });
        await tx.diagnosticTestItem.create({ data: { testId: t.id, exerciseId: row.id, order: i + 1 } });
      }
      return t;
    });
  }

  await db.adaptiveRuleSet.upsert({ where: { code: "DEFAULT" }, create: { code: "DEFAULT", rules: DEFAULT_RULES, status: "PUBLISHED" }, update: {} });
  const games = await seedGamification(db, chapter.id, skillId);
  let state = "en relecture (aucun relecteur fourni)";
  if (opts.approveAs) {
    const current = await db.chapter.findUniqueOrThrow({ where: { id: chapter.id }, select: { status: true } });
    if (current.status === "IN_REVIEW") {
      await recordReview(db, { chapterId: chapter.id, reviewerUserId: opts.approveAs, decision: "APPROVED" });
      await publishChapter(db, chapter.id, now);
    }
    state = "publié après approbation";
  } else if ((await db.chapter.findUniqueOrThrow({ where: { id: chapter.id }, select: { status: true } })).status === "PUBLISHED") {
    state = "déjà publié";
  }
  return `chapitre (${state}) « ${chapter.title} » : ${SKILLS.length} compétences, ${LESSONS.length} leçons, ${exercisesCreated} exercices ajoutés, diagnostic de ${DIAGNOSTIC.length} questions, ${games}`;
}

/** Jeux, Boss Battle, badges, missions et règles de récompense (lot 3). */
async function seedGamification(db: Db, chapterId: string, skillId: Map<string, string>): Promise<string> {
  const { GAMES, BADGES, MISSIONS } = eq2Seconde;

  const badgeId = new Map<string, string>();
  for (const b of BADGES) {
    const row = await db.badge.upsert({
      where: { code: b.code },
      create: { code: b.code, name: b.name, description: b.description, iconKey: b.iconKey, isTrophy: b.isTrophy, tier: b.tier, criteria: b.criteria },
      update: {},
    });
    badgeId.set(b.code, row.id);
  }

  // Une ligne d'exercice par (générateur, difficulté) joué en partie, pour rattacher les tentatives.
  let poolCreated = 0;
  const used = new Set<ChapterGeneratorKey>();
  for (const g of GAMES) for (const r of [...g.rules.rounds, ...(g.rules.boss?.extraRounds ?? [])]) used.add(r.generator as ChapterGeneratorKey);
  for (const gen of used) for (const d of [1, 2, 3]) {
    const exists = await db.exercise.findFirst({ where: { chapterId, generator: gen, difficulty: d } });
    if (exists) continue;
    await db.exercise.create({
      data: {
        chapterId, skillId: skillId.get(GENERATORS[gen].skill)!, type: TYPE_OF[gen], difficulty: d, generator: gen, status: "IN_REVIEW", offlineAllowed: false,
        statement: { kind: "generated", generator: gen }, answerSpec: { kind: "generated" }, solution: { kind: "generated" }, hints: [],
      },
    });
    poolCreated++;
  }

  for (const g of GAMES) {
    const game = await db.game.upsert({
      where: { code: g.code },
      create: { chapterId, code: g.code, name: g.name, mechanic: g.rules.mechanic, rules: g.rules, config: { pitch: g.pitch, unlockAfter: g.unlockAfter, scene: g.scene }, status: "IN_REVIEW" },
      update: {},
    });
    if (g.boss && g.rules.boss) {
      await db.bossBattle.upsert({
        where: { gameId: game.id },
        create: { gameId: game.id, name: g.boss.name, maxHp: g.rules.boss.maxHp, playerHp: g.rules.lives, phases: g.boss.phases, rewardXp: g.boss.rewardXp, rewardBadgeId: badgeId.get(g.boss.rewardBadge) ?? null },
        update: {},
      });
    }
  }

  for (const m of MISSIONS) {
    await db.mission.upsert({
      where: { code: m.code },
      create: { code: m.code, kind: m.kind, title: m.title, criteria: m.criteria, rewardXp: m.rewardXp, status: "PUBLISHED" },
      update: {},
    });
  }

  await db.appSetting.upsert({ where: { key: "gamification.rules" }, create: { key: "gamification.rules", value: DEFAULT_REWARD_RULES }, update: {} });
  return `${GAMES.length} jeux, ${BADGES.length} badges, ${MISSIONS.length} missions, ${poolCreated} exercices de jeu ajoutés`;
}
