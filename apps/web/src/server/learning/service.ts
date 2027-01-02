import "server-only";
import { randomBytes } from "node:crypto";
import {
  AdaptiveRules, DEFAULT_RULES, ExerciseStatement, StaticExercise, applyAttempt, diagnose, difficultyFor, emptyState,
  anyBoardOf, generate, grade, inputFor, isBoard, isGeneratorKey, isLab, labView, LessonExplanation, localeOfGenerator, recommend, unlockState, WorkedExample,
  type AnswerSpec, type AnyBoard, type Difficulty, type Figure, type LabView, type Layout, type Recommendation, type Result, type SkillNode, type SkillState, type Verdict,
} from "@p2/pedagogy";
import { Prisma, type Tx } from "@p2/db";
import { asUser, system } from "../db";
import { attemptIdFor, signTicket, verifyTicket, type ExerciseTicket } from "./token";
import { award, lockStudent, loadRewardRules, type RewardSummary } from "../gamification/service";
import { hintsOf, reviewOf, type Review } from "./review";
import { accessFor, consumeActivity, hasBenefit, quotaMessage, QuotaExceeded } from "@/server/billing/entitlements";
import { BENEFITS, SCIENCE_SUBJECTS, type BenefitKey } from "@/server/billing/benefits";

export class LearningError extends Error {
  constructor(public status: 402 | 403 | 404 | 409 | 422 | 429, message: string) { super(message); }
}

/** Avantage réservé à un abonnement que l'élève n'a pas : 402, comme une offre gratuite épuisée. */
export class BenefitLockedError extends LearningError {
  constructor(public benefit: BenefitKey, lang: "fr" | "en" = "fr") {
    const b = BENEFITS[benefit];
    super(402, lang === "en" ? `"${b.labelEn}" is part of a subscription. Ask your parent or your school.` : `« ${b.label} » fait partie d'un abonnement. Demande à ton parent ou à ton établissement.`);
  }
}
/** À appeler côté serveur avant d'ouvrir une fonction réservée. */
export async function requireBenefit(userId: string, key: BenefitKey, lang: "fr" | "en" = "fr"): Promise<void> {
  if (!(await hasBenefit(system("droits d'accès de l'élève connecté"), userId, key))) throw new BenefitLockedError(key, lang);
}

// ───────── règles ─────────

export async function loadRules(): Promise<AdaptiveRules> {
  const row = await system("lecture des règles adaptatives publiées").adaptiveRuleSet.findFirst({ where: { code: "DEFAULT", status: "PUBLISHED" } });
  const parsed = row ? AdaptiveRules.safeParse(row.rules) : null;
  return parsed?.success ? parsed.data : DEFAULT_RULES;
}

// ───────── instances d'exercice ─────────

type ExerciseRow = { id: string; version: number; type: string; difficulty: number; statement: unknown; answerSpec: unknown; solution: unknown; hints: unknown; generator: string | null; skillId: string };
type Instance = { statement: string; question: string; input: string; spec: AnswerSpec; solution: string[]; hints: string[]; difficulty: Difficulty;
  /** Langue de l'exercice : sert à lire la réponse (12,500 ou 12 500) et à écrire la correction. */
  lang: "fr" | "en"; figure?: Figure | undefined; layout?: Layout | undefined };

/** Reconstruit l'exercice côté serveur (jamais depuis le navigateur), contenu revalidé. */
export function instanceOf(ex: ExerciseRow, seed: number, difficulty: Difficulty): Instance {
  const st = ExerciseStatement.parse(ex.statement);
  if (st.kind === "generated") {
    if (!ex.generator || !isGeneratorKey(ex.generator) || ex.generator !== st.generator) throw new Error(`exercice ${ex.id} : générateur incohérent`);
    const g = generate(ex.generator, seed, difficulty);
    return { statement: g.statement, question: g.question, input: g.input, spec: g.spec, solution: g.solution, hints: g.hints, difficulty, lang: localeOfGenerator(ex.generator), figure: g.figure, layout: g.layout };
  }
  const s = StaticExercise.parse({ statement: ex.statement, answerSpec: ex.answerSpec, solution: ex.solution, hints: ex.hints });
  if (inputFor(s.answerSpec) !== s.statement.input) throw new Error(`exercice ${ex.id} : type de réponse incohérent`);
  return { statement: s.statement.statement, question: s.statement.question, input: s.statement.input, spec: s.answerSpec, solution: s.solution.steps, hints: s.hints, difficulty: ex.difficulty as Difficulty, lang: "fr" };
}

export type PartView = { id: string; label: string; input: string; choices?: { id: string; label: string }[] };
export type ExerciseView = {
  token: string; statement: string; question: string; input: string; difficulty: Difficulty;
  choices?: { id: string; label: string }[]; parts?: PartView[]; hints: string[];
  lang: "fr" | "en"; figure?: Figure; layout?: Layout; grid?: { xmin: number; xmax: number; ymin: number; ymax: number };
  /** Plateau de manipulation : de quoi dessiner les pièces, jamais la réponse attendue. */
  board?: AnyBoard;
  /** Plateau de physique ou de chimie, sur le même principe. */
  lab?: LabView;
};

/** Ce que voit le navigateur : l'énoncé, jamais la réponse attendue. */
export function viewOf(token: string, i: Instance): ExerciseView {
  const v: ExerciseView = { token, statement: i.statement, question: i.question, input: i.input, difficulty: i.difficulty, hints: hintsOf(i), lang: i.lang };
  if (i.figure) v.figure = i.figure;
  if (i.layout) v.layout = i.layout;
  // les étiquettes arrivent déjà mélangées par le générateur
  if (i.spec.type === "ORDER") v.choices = i.spec.items;
  if (i.spec.type === "POINT") v.grid = i.spec.grid;
  if (isBoard(i.spec)) v.board = anyBoardOf(i.spec);
  if (isLab(i.spec)) v.lab = labView(i.spec);
  if (i.spec.type === "MULTIPLE_CHOICE") v.choices = i.spec.options;
  if (i.spec.type === "MULTI_STEP") v.parts = i.spec.parts.map((p) => ({ id: p.id, label: p.label, input: inputFor(p.spec), ...(p.spec.type === "MULTIPLE_CHOICE" ? { choices: p.spec.options } : {}) }));
  return v;
}

const nonce = () => randomBytes(12).toString("base64url");
/** Un élément au hasard. */
const pickOne = <T>(xs: readonly T[]): T => xs[randomBytes(4).readUInt32BE(0) % xs.length]!;
const newSeed = () => (randomBytes(4).readUInt32BE(0) % 2 ** 31) + 1;

// ───────── état du chapitre ─────────

export const toState = (p: { mastery: Prisma.Decimal; status: SkillState["status"]; attempts: number; correct: number; errorCounts: unknown; lastAttemptAt: Date | null; nextReviewAt: Date | null } | undefined): SkillState =>
  p ? { mastery: Number(p.mastery), status: p.status, attempts: p.attempts, correct: p.correct, errorCounts: (p.errorCounts ?? {}) as Record<string, number>, lastAttemptAt: p.lastAttemptAt, nextReviewAt: p.nextReviewAt } : emptyState();

/** Met à jour la maîtrise d'une compétence après une réponse corrigée (ligne verrouillée : pas de mise à jour perdue). */
export async function recordMastery(tx: Tx, userId: string, skillId: string, v: Verdict, hints: number, rules: AdaptiveRules, now: Date, lang: "fr" | "en" = "fr") {
  await tx.learningProgress.upsert({ where: { studentId_skillId: { studentId: userId, skillId } }, create: { studentId: userId, skillId }, update: {} });
  await tx.$queryRaw`SELECT id FROM learning_progress WHERE student_id = ${userId}::uuid AND skill_id = ${skillId}::uuid FOR UPDATE`;
  const lp = await tx.learningProgress.findUniqueOrThrow({ where: { studentId_skillId: { studentId: userId, skillId } } });
  const upd = applyAttempt(toState(lp), { score: v.score, hintsUsed: hints, errorType: v.errorType, correct: v.correct }, rules, now, lang);
  await tx.learningProgress.update({
    where: { id: lp.id },
    data: { mastery: upd.state.mastery, status: upd.state.status, attempts: upd.state.attempts, correct: upd.state.correct, errorCounts: upd.state.errorCounts, lastAttemptAt: now, nextReviewAt: upd.state.nextReviewAt },
  });
  return upd;
}

export type LessonStatus = "COMPLETED" | "IN_PROGRESS" | "AVAILABLE" | "LOCKED";

/**
 * Chapitres d'un élève : ceux de sa classe, communs à toutes les séries ou
 * ouverts à la sienne. Un chapitre d'une autre classe reste introuvable (404).
 */
export function forStudent(st: { academicLevelId: string | null; trackId: string | null }) {
  return {
    academicLevelId: st.academicLevelId ?? "00000000-0000-0000-0000-000000000000",
    OR: [{ tracks: { none: {} } }, ...(st.trackId ? [{ tracks: { some: { trackId: st.trackId } } }] : [])],
  };
}

/** Tableau de bord : chapitres publiés pour l'élève, groupés par matière. */
export async function studentChapters(userId: string) {
  return asUser(userId, async (tx) => {
    const student = await tx.student.findUnique({ where: { userId }, select: { academicLevelId: true, trackId: true } });
    if (!student?.academicLevelId) return [];
    const rows = await tx.chapter.findMany({
      // un boss de classe n'a pas de leçon : il se trouve dans l'arène, pas ici
      where: { status: "PUBLISHED", lessons: { some: { status: "PUBLISHED" } }, ...forStudent(student) },
      orderBy: [{ subject: { name: "asc" } }, { order: "asc" }],
      select: {
        id: true, slug: true, title: true, summary: true,
        subject: { select: { code: true, name: true, nameEn: true } },
        lessons: { where: { status: "PUBLISHED" }, select: { id: true } },
      },
    });
    const done = await tx.lessonProgress.findMany({
      where: { studentId: userId, status: "COMPLETED", lessonId: { in: rows.flatMap((r) => r.lessons.map((l) => l.id)) } }, select: { lessonId: true },
    });
    const completed = new Set(done.map((d) => d.lessonId));
    const bySubject = new Map<string, { code: string; name: string; nameEn: string | null; chapters: { slug: string; title: string; summary: string | null; lessons: number; completed: number }[] }>();
    for (const r of rows) {
      const g = bySubject.get(r.subject.code) ?? { ...r.subject, chapters: [] };
      g.chapters.push({ slug: r.slug, title: r.title, summary: r.summary, lessons: r.lessons.length, completed: r.lessons.filter((l) => completed.has(l.id)).length });
      bySubject.set(r.subject.code, g);
    }
    return [...bySubject.values()];
  });
}

async function loadChapter(userId: string, chapterSlug: string) {
  return asUser(userId, async (tx) => {
    const student = await tx.student.findUnique({ where: { userId }, select: { userId: true, academicLevelId: true, trackId: true } });
    if (!student) throw new LearningError(403, "Réservé aux élèves.");
    if (!student.academicLevelId) throw new LearningError(404, "Chapitre introuvable.");
    const chapter = await tx.chapter.findFirst({
      where: { slug: chapterSlug, status: "PUBLISHED", ...forStudent(student) },
      include: {
        academicLevel: { select: { curriculum: { select: { subsystem: true } } } }, subject: { select: { code: true } },
        lessons: { where: { status: "PUBLISHED" }, orderBy: { order: "asc" } },
        skills: { orderBy: { order: "asc" }, include: { prerequisites: { include: { requires: { select: { code: true } } } } } },
        diagnostics: { where: { status: "PUBLISHED" }, take: 1, orderBy: { createdAt: "asc" }, include: { _count: { select: { items: true } } } },
      },
    });
    if (!chapter) throw new LearningError(404, "Chapitre introuvable.");
    const skillIds = chapter.skills.map((s) => s.id);
    // requêtes en série : une transaction n'a qu'une connexion
    const lessonIds = chapter.lessons.map((l) => l.id);
    const progress = await tx.learningProgress.findMany({ where: { studentId: userId, skillId: { in: skillIds } } });
    const lessonProgress = await tx.lessonProgress.findMany({ where: { studentId: userId, lessonId: { in: lessonIds } } });
    const correctByLesson = await tx.exerciseAttempt.groupBy({ by: ["contextId"], where: { studentId: userId, context: "LESSON", isCorrect: true, contextId: { in: lessonIds } }, _count: { _all: true } });
    const results = chapter.diagnostics[0] ? await tx.diagnosticResult.findMany({ where: { studentId: userId, testId: chapter.diagnostics[0].id, completedAt: { not: null } }, orderBy: { attemptNumber: "desc" }, take: 1 }) : [];
    return { chapter, progress, lessonProgress, correctByLesson, lastDiagnostic: results[0] ?? null };
  });
}

/** « Valide d'abord … », avec l'autre chemin (la maîtrise des prérequis) quand il existe vraiment. */
function lockedReason(prevTitle: string, unlock: { unlocked: boolean; reason: string } | null, lang: "fr" | "en"): string {
  const other = unlock && !unlock.unlocked ? unlock.reason.replace(/^(À débloquer : a|To unlock: r)/, (m) => m.at(-1)!) : null;
  if (lang === "en") return `Complete "${prevTitle}" first${other ? `, or ${other}` : "."}`;
  return `Valide d'abord « ${prevTitle} »${other ? ` ou ${other}` : "."}`;
}

export async function chapterState(userId: string, chapterSlug: string, now = new Date()) {
  const [data, rules] = await Promise.all([loadChapter(userId, chapterSlug), loadRules()]);
  const { chapter } = data;
  // les classes techniques ne sont pas encore ouvertes : leur programme reste masqué par la RLS, donc nul ici
  const level = chapter.academicLevel as { curriculum: { subsystem: string } | null } | null;
  const lang = level?.curriculum?.subsystem === "ANGLOPHONE" ? "en" as const : "fr" as const;
  const tr = (fr: string, en: string) => (lang === "en" ? en : fr);
  const codeOf = new Map(chapter.skills.map((s) => [s.id, s.code]));
  const nodes: SkillNode[] = chapter.skills.map((s) => ({ code: s.code, name: s.name, order: s.order, prerequisites: s.prerequisites.map((p) => p.requires.code) }));
  const states = new Map<string, SkillState>(data.progress.map((p) => [codeOf.get(p.skillId)!, toState(p)]));
  const correct = new Map(data.correctByLesson.map((c) => [c.contextId!, c._count._all]));
  const lp = new Map(data.lessonProgress.map((p) => [p.lessonId, p]));

  const lessons = chapter.lessons.map((l, i) => {
    const expl = LessonExplanation.parse(l.explanation);
    const skill = nodes.find((n) => n.code === codeOf.get(l.skillId ?? ""));
    const prev = chapter.lessons[i - 1];
    const done = lp.get(l.id)?.status === "COMPLETED";
    let status: LessonStatus, reason: string;
    if (done) { status = "COMPLETED"; reason = tr("Leçon validée.", "Lesson completed."); }
    else if (!prev || lp.get(prev.id)?.status === "COMPLETED") { status = (correct.get(l.id) ?? 0) > 0 ? "IN_PROGRESS" : "AVAILABLE"; reason = prev ? tr(`Ouverte : « ${prev.title} » est validée.`, `Open: "${prev.title}" is completed.`) : tr("Première leçon du chapitre.", "First lesson of the chapter."); }
    else if (skill && skill.prerequisites.length && unlockState(skill, states, nodes, rules).unlocked) { status = (correct.get(l.id) ?? 0) > 0 ? "IN_PROGRESS" : "AVAILABLE"; reason = tr("Ouverte : ton diagnostic et tes exercices montrent que les prérequis sont acquis.", "Open: your diagnostic test and exercises show you have what you need."); }
    else { status = "LOCKED"; reason = lockedReason(prev.title, skill ? unlockState(skill, states, nodes, rules, lang) : null, lang); }
    return { id: l.id, slug: l.slug, title: l.title, order: l.order, skillCode: skill?.code ?? null, status, reason, correct: correct.get(l.id) ?? 0, needed: expl.completion.correctNeeded };
  });

  const skills = nodes.map((n) => ({ ...n, state: states.get(n.code) ?? emptyState() }));
  const rec: Recommendation = recommend(nodes, states, rules, now, lang);
  const recLesson = rec.skill ? lessons.find((l) => l.skillCode === rec.skill && l.status !== "LOCKED") ?? null : null;
  return {
    chapter: { id: chapter.id, slug: chapter.slug, title: chapter.title, summary: chapter.summary, lang, subject: chapter.subject.code },
    diagnostic: chapter.diagnostics[0] ? { testId: chapter.diagnostics[0].id, items: chapter.diagnostics[0]._count.items, last: data.lastDiagnostic } : null,
    lessons, skills, recommendation: { ...rec, lessonSlug: recLesson?.slug ?? null }, rules,
  };
}

export async function lessonPage(userId: string, chapterSlug: string, lessonSlug: string) {
  const st = await chapterState(userId, chapterSlug);
  const lesson = st.lessons.find((l) => l.slug === lessonSlug);
  if (!lesson) throw new LearningError(404, "Leçon introuvable.");
  if (lesson.status === "LOCKED") throw new LearningError(403, lesson.reason);
  const row = await asUser(userId, (tx) => tx.lesson.findUniqueOrThrow({ where: { id: lesson.id } }));
  const index = st.lessons.findIndex((l) => l.id === lesson.id);
  return {
    state: st, lesson, explanation: LessonExplanation.parse(row.explanation), workedExample: WorkedExample.parse(row.workedExample),
    next: st.lessons[index + 1] ?? null,
  };
}

// ───────── exercices de leçon ─────────

export async function startLessonExercise(userId: string, chapterSlug: string, lessonSlug: string): Promise<ExerciseView> {
  const { state, lesson } = await lessonPage(userId, chapterSlug, lessonSlug); // contrôle : leçon publiée et ouverte pour cet élève
  if (SCIENCE_SUBJECTS.has(state.chapter.subject)) await requireBenefit(userId, "sciences", state.chapter.lang);
  const access = await accessFor(system("droits d'accès de l'élève connecté"), userId);
  if (!access.premium && access.remaining === 0) throw new LearningError(402, quotaMessage(new QuotaExceeded(access.limit, access.resetAt, access.subscribed), state.chapter.lang));
  const skill = state.skills.find((s) => s.code === lesson.skillCode);
  const wanted = difficultyFor(skill?.state ?? emptyState(), state.rules).difficulty;
  const rows = await asUser(userId, (tx) => tx.exercise.findMany({ where: { lessonId: lesson.id, status: "PUBLISHED" }, orderBy: { difficulty: "asc" } }));
  if (rows.length === 0) throw new LearningError(404, "Aucun exercice publié pour cette leçon.");
  // Une leçon a plusieurs exercices par niveau : on donne celui que l'élève a le moins fait. À égalité, d'abord le jeu de base de la leçon, puis une situation au hasard.
  const gap = Math.min(...rows.map((r) => Math.abs(r.difficulty - wanted))), near = rows.filter((r) => Math.abs(r.difficulty - wanted) === gap);
  const tried = near.length < 2 ? new Map<string, number>() : new Map((await asUser(userId, (tx) => tx.exerciseAttempt.groupBy({ by: ["exerciseId"], where: { studentId: userId, context: "LESSON", contextId: lesson.id, exerciseId: { in: near.map((r) => r.id) } }, _count: { _all: true } }))).map((a) => [a.exerciseId, a._count._all]));
  const least = Math.min(...near.map((r) => tried.get(r.id) ?? 0)), fresh = near.filter((r) => (tried.get(r.id) ?? 0) === least), base = fresh.filter((r) => !r.generator?.startsWith("cas-"));
  const row = pickOne(base.length ? base : fresh);
  const d = (row.generator ? wanted : row.difficulty) as Difficulty;
  const seed = row.generator ? newSeed() : 0;
  const token = signTicket({ u: userId, e: row.id, ev: row.version, s: seed, d, c: "LESSON", x: lesson.id, n: nonce() });
  return viewOf(token, instanceOf(row, seed, d));
}

export type Correction = {
  verdict: Verdict;
  solution: string[];
  review: Review;
  masteryReasons: string[];
  lesson: { completedNow: boolean; correct: number; needed: number } | null;
  rewards: RewardSummary;
  next: ExerciseView | null;
  /** Offre gratuite épuisée pour aujourd'hui : message à afficher, plus d'exercice proposé. */
  quotaReached: string | null;
};


/** Corrige une réponse. Rien n'est enregistré si la saisie est illisible. */
export async function submitExercise(userId: string, token: unknown, answer: unknown, hintsUsed: number, durationMs: number, chapterSlug: string): Promise<{ unreadable: string } | Correction> {
  const t = verifyTicket(token, userId);
  if (!t || (t.c !== "LESSON" && t.c !== "PRACTICE" && t.c !== "REVIEW")) throw new LearningError(403, "Exercice expiré ou non valable. Recharge la page pour en obtenir un nouveau.");
  const row = await asUser(userId, (tx) => tx.exercise.findFirst({ where: { id: t.e, status: "PUBLISHED" } }));
  if (!row) throw new LearningError(404, "Cet exercice n'est plus disponible.");
  if (row.version !== t.ev) throw new LearningError(409, "Cet exercice vient d'être mis à jour. Recharge la page.");
  const inst = instanceOf(row, t.s, t.d);
  if (row.lessonId && t.c === "LESSON" && row.lessonId !== t.x) throw new LearningError(403, "Exercice non valable pour cette leçon.");

  const result: Result = grade(inst.spec, answer, inst.lang) /* forme validée par le moteur (zod) */;
  if (result.status === "unreadable") return { unreadable: result.message };

  const hints = Math.max(0, Math.min(hintsOf(inst).length, Math.floor(Number(hintsUsed) || 0)));
  const rules = await loadRules();
  const rewardRules = await loadRewardRules();
  const now = new Date();
  const lessonMeta = t.c === "LESSON" && t.x
    ? await asUser(userId, (tx) => tx.lesson.findFirst({ where: { id: t.x!, status: "PUBLISHED" }, select: { id: true, chapterId: true, order: true, explanation: true, title: true } }))
    : null;

  const out = await system("enregistrement d'une réponse corrigée par le serveur").$transaction(async (tx) => {
    try {
      await consumeActivity(tx, userId, now); // offre gratuite : une activité par réponse corrigée
    } catch (e) {
      if (e instanceof QuotaExceeded) throw new LearningError(402, quotaMessage(e, inst.lang));
      throw e;
    }
    await lockStudent(tx, userId);
    let attemptId: string;
    try {
      attemptId = (await tx.exerciseAttempt.create({
        select: { id: true },
        data: {
          studentId: userId, exerciseId: row.id, exerciseVersion: row.version, context: t.c, contextId: t.x,
          params: { seed: t.s, difficulty: t.d }, answer: answer as Prisma.InputJsonValue, isCorrect: result.correct, score: result.score,
          errorType: result.errorType, durationMs: Math.max(0, Math.min(3 * 3600_000, Math.floor(Number(durationMs) || 0))), hintsUsed: hints,
          clientAttemptId: attemptIdFor(t),
        },
      })).id;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new LearningError(409, "Cet exercice a déjà été corrigé.");
      throw e;
    }
    const upd = await recordMastery(tx, userId, row.skillId, result, hints, rules, now, inst.lang);

    let lesson: Correction["lesson"] = null;
    if (lessonMeta) {
      const needed = LessonExplanation.parse(lessonMeta.explanation).completion.correctNeeded;
      const correct = await tx.exerciseAttempt.count({ where: { studentId: userId, context: "LESSON", contextId: lessonMeta.id, isCorrect: true } });
      const existing = await tx.lessonProgress.findUnique({ where: { studentId_lessonId: { studentId: userId, lessonId: lessonMeta.id } } });
      const completedNow = correct >= needed && existing?.status !== "COMPLETED";
      await tx.lessonProgress.upsert({
        where: { studentId_lessonId: { studentId: userId, lessonId: lessonMeta.id } },
        create: { studentId: userId, lessonId: lessonMeta.id, status: completedNow ? "COMPLETED" : "IN_PROGRESS", startedAt: now, completedAt: completedNow ? now : null },
        update: completedNow ? { status: "COMPLETED", completedAt: now } : existing?.status === "COMPLETED" ? {} : { status: "IN_PROGRESS" },
      });
      if (completedNow) {
        const next = await tx.lesson.findFirst({ where: { chapterId: lessonMeta.chapterId, status: "PUBLISHED", order: { gt: lessonMeta.order } }, orderBy: { order: "asc" }, select: { id: true } });
        if (next) await tx.lessonProgress.upsert({ where: { studentId_lessonId: { studentId: userId, lessonId: next.id } }, create: { studentId: userId, lessonId: next.id, status: "AVAILABLE" }, update: {} });
      }
      lesson = { completedNow, correct: Math.min(correct, needed), needed };
    }
    const rewards = await award(tx, userId, [
      { kind: "answer", attemptId, skillId: row.skillId, difficulty: inst.difficulty, score: result.score, correct: result.correct, hintsUsed: hints },
      ...(lesson?.completedNow && lessonMeta ? [{ kind: "lesson_completed" as const, lessonId: lessonMeta.id, title: lessonMeta.title }] : []),
    ], rewardRules, now, inst.lang);
    return { upd, lesson, rewards };
  });

  // exercice similaire : même exercice, nouvelle graine, difficulté ajustée à la nouvelle maîtrise
  let next: ExerciseView | null = null;
  let quotaReached: string | null = null;
  if (t.c === "LESSON" && lessonMeta) {
    try {
      next = await startLessonExercise(userId, chapterSlug, (await asUser(userId, (tx) => tx.lesson.findUniqueOrThrow({ where: { id: lessonMeta.id }, select: { slug: true } }))).slug);
    } catch (e) {
      if (!(e instanceof LearningError && e.status === 402)) throw e;
      quotaReached = e.message;
    }
  }
  return { verdict: result, solution: inst.solution, review: reviewOf(inst.spec, inst.solution, row.generator, inst.lang, t.s), masteryReasons: out.upd.reasons, lesson: out.lesson, rewards: out.rewards, next, quotaReached };
}

// ───────── diagnostic ─────────

export async function startDiagnostic(userId: string, chapterSlug: string) {
  const st = await chapterState(userId, chapterSlug);
  if (!st.diagnostic) throw new LearningError(404, "Pas de diagnostic pour ce chapitre.");
  const items = await asUser(userId, (tx) => tx.diagnosticTestItem.findMany({ where: { testId: st.diagnostic!.testId, exercise: { status: "PUBLISHED" } }, orderBy: { order: "asc" }, include: { exercise: true } }));
  const n = nonce();
  return {
    state: st,
    items: items.map((it) => {
      const inst = instanceOf(it.exercise, 0, it.exercise.difficulty as Difficulty);
      return viewOf(signTicket({ u: userId, e: it.exercise.id, ev: it.exercise.version, s: 0, d: inst.difficulty, c: "DIAGNOSTIC", x: st.diagnostic!.testId, n }), inst);
    }),
    startedAt: Date.now(),
  };
}

export type DiagnosticOutcome =
  /** Clé : position de la réponse dans la liste envoyée. Rien n'est enregistré. */
  | { unreadable: Record<string, string> }
  | { score: number; startLevel: Difficulty; reasons: string[]; items: { statement: string; verdict: Verdict; solution: string[] }[]; skillScores: { name: string; score: number }[]; rewards: RewardSummary };

export async function submitDiagnostic(userId: string, chapterSlug: string, answers: { token: unknown; answer: unknown }[], startedAt: number): Promise<DiagnosticOutcome> {
  const st = await chapterState(userId, chapterSlug);
  if (!st.diagnostic) throw new LearningError(404, "Pas de diagnostic pour ce chapitre.");
  const testId = st.diagnostic.testId;
  const tickets = answers.map((a) => ({ t: verifyTicket(a.token, userId), answer: a.answer }));
  if (tickets.some((x) => !x.t || x.t.c !== "DIAGNOSTIC" || x.t.x !== testId)) throw new LearningError(403, "Diagnostic expiré. Recharge la page.");
  const items = await asUser(userId, (tx) => tx.diagnosticTestItem.findMany({ where: { testId }, include: { exercise: { include: { skill: { select: { code: true, name: true } } } } }, orderBy: { order: "asc" } }));
  const ids = new Set(tickets.map((x) => x.t!.e));
  if (answers.length !== items.length || ids.size !== items.length || items.some((it) => !ids.has(it.exerciseId))) throw new LearningError(422, "Réponds aux 10 questions.");
  const nonces = new Set(tickets.map((x) => x.t!.n));
  if (nonces.size !== 1) throw new LearningError(403, "Diagnostic incohérent. Recharge la page.");

  const graded = items.map((it) => {
    const idx = tickets.findIndex((k) => k.t!.e === it.exerciseId);
    const x = tickets[idx]!;
    const inst = instanceOf(it.exercise, 0, it.exercise.difficulty as Difficulty);
    return { it, idx, t: x.t as ExerciseTicket, answer: x.answer, inst, r: grade(inst.spec, x.answer, inst.lang) };
  });
  const unreadable = Object.fromEntries(graded.filter((g) => g.r.status === "unreadable").map((g) => [String(g.idx), (g.r as { message: string }).message]));
  if (Object.keys(unreadable).length) return { unreadable };

  const rules = await loadRules();
  const verdicts = graded.map((g) => ({ ...g, v: g.r as Verdict }));
  const dx = diagnose(verdicts.map((g) => ({ skill: g.it.exercise.skill.code, score: g.v.score })), rules);
  const now = new Date();
  const rewardRules = await loadRewardRules();
  const rewards = await system("enregistrement du diagnostic corrigé par le serveur").$transaction(async (tx) => {
    await lockStudent(tx, userId);
    const last = await tx.diagnosticResult.findFirst({ where: { studentId: userId, testId }, orderBy: { attemptNumber: "desc" }, select: { attemptNumber: true } });
    try {
      for (const g of verdicts) {
        await tx.exerciseAttempt.create({
          data: { studentId: userId, exerciseId: g.it.exerciseId, exerciseVersion: g.it.exercise.version, context: "DIAGNOSTIC", contextId: testId, answer: g.answer as Prisma.InputJsonValue, isCorrect: g.v.correct, score: g.v.score, errorType: g.v.errorType, durationMs: 0, clientAttemptId: attemptIdFor(g.t) },
        });
      }
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new LearningError(409, "Ce diagnostic a déjà été corrigé.");
      throw e;
    }
    await tx.diagnosticResult.create({
      data: { studentId: userId, testId, attemptNumber: (last?.attemptNumber ?? 0) + 1, score: dx.score, skillScores: dx.skillScores, startLevel: dx.startLevel, startedAt: new Date(Math.min(Math.max(startedAt, now.getTime() - 6 * 3600_000), now.getTime())), completedAt: now },
    });
    // maîtrise de départ : ne fait jamais baisser une maîtrise déjà acquise en exercice
    for (const [code, m] of Object.entries(dx.initialMastery)) {
      const skill = st.skills.find((s) => s.code === code);
      const skillRow = verdicts.find((g) => g.it.exercise.skill.code === code)!.it.exercise.skillId;
      if (!skill) continue;
      await tx.learningProgress.upsert({
        where: { studentId_skillId: { studentId: userId, skillId: skillRow } },
        create: { studentId: userId, skillId: skillRow, mastery: m },
        update: skill.state.attempts === 0 && skill.state.mastery < m ? { mastery: m } : {},
      });
    }
    // XP du diagnostic : une seule fois par test (clé d'idempotence), aucune XP par question
    return award(tx, userId, [{ kind: "diagnostic", testId }], rewardRules, now);
  });
  return {
    score: dx.score, startLevel: dx.startLevel, reasons: dx.reasons,
    items: verdicts.map((g) => ({ statement: `${g.inst.statement} ${g.inst.question}`, verdict: g.v, solution: g.inst.solution })),
    skillScores: st.skills.filter((s) => s.code in dx.skillScores).map((s) => ({ name: s.name, score: dx.skillScores[s.code]! })),
    rewards,
  };
}
