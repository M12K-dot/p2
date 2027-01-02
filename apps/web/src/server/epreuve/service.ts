import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { z } from "zod";
import { LessonExplanation, WorkedExample, grade, type Difficulty, type LessonExplanation as Explanation, type WorkedExample as Example } from "@p2/pedagogy";
import {
  MAX_TEXTE, analyserQuestions, competencesOuvertes, decouper, estCompetence, generateursProches, matieresDe, methode, nomCompetence, propre,
  type Classe, type Competence, type Matiere, type Methode, type QuestionAnalysee, type QuestionLue,
} from "@p2/pedagogy/epreuve";
import { Prisma, type Tx } from "@p2/db";
import { asUser, system } from "../db";
import { LearningError, instanceOf, requireBenefit, submitExercise, viewOf, type ExerciseView } from "../learning/service";
import { attemptIdFor, signTicket, verifyTicket } from "../learning/token";
import { hasBenefit } from "../billing/entitlements";

/**
 * L'épreuve de l'élève : il dépose son texte, P2 la découpe, reconnaît les leçons,
 * calcule ce qu'il sait calculer et propose les cours, des exercices du même genre
 * et une épreuve blanche. Tout passe par asUser : la base ne montre à un élève que
 * ses propres épreuves. Seul le texte arrive ici, jamais le PDF ni la photo.
 */

/** À augmenter quand le moteur progresse : les épreuves déjà déposées se recalculent à l'ouverture. */
export const ENGINE_VERSION = 1;
export const LIMITS = { papers: 30, perDay: 10, questions: 80, title: 120, body: 4000, statement: 12_000, comment: 500 } as const;
/** Une épreuve peut être en train d'être passée : les réponses calculées attendent, le reste s'ouvre tout de suite. */
export const ANSWERS_AFTER_MS = 3 * 3600_000;
/** Niveaux des exercices proches : deux faciles, deux moyens, un difficile, et la leçon est prête. */
export const STEPS: readonly Difficulty[] = [1, 1, 2, 2, 3];
/** Une copie se rend dans la journée : ses billets d'exercice ne valent pas plus de 24 h. */
export const MOCK = { min: 3, max: 12, minutesEach: 6, openMs: 23 * 3600_000 } as const;

export const SUBJECTS = ["MATH", "PHYSICS", "CHEMISTRY", "PCT"] as const satisfies readonly Matiere[];
const Solution = z.object({ competence: z.string(), reponse: z.string(), etapes: z.array(z.string()), partiel: z.boolean().optional() });
const Candidates = z.array(z.string());
const Item = z.object({ q: z.uuid(), e: z.uuid(), ev: z.int(), s: z.int(), d: z.union([z.literal(1), z.literal(2), z.literal(3)]), n: z.string(), t: z.int(), p: z.number() });
type Item = z.infer<typeof Item>;
type Lang = "fr" | "en";
const isUuid = (v: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
const say = (l: Lang, fr: string, en: string) => (l === "en" ? en : fr);

// ───────── l'élève et sa classe ─────────

type Who = { classe: Classe; lang: Lang; levelId: string; trackId: string | null; order: number; curriculumId: string; levelName: string };
async function who(userId: string): Promise<Who> {
  const st = await asUser(userId, (tx) => tx.student.findUnique({
    where: { userId },
    select: { trackId: true, track: { select: { code: true } }, academicLevel: { select: { id: true, code: true, name: true, order: true, curriculumId: true, curriculum: { select: { code: true, subsystem: true } } } } },
  }));
  if (!st) throw new LearningError(403, "Réservé aux élèves.");
  const l = st.academicLevel;
  if (!l?.curriculum) throw new LearningError(404, "Choisis d'abord ta classe.");
  return {
    classe: { curriculum: l.curriculum.code, level: l.code, track: st.track?.code ?? null }, lang: l.curriculum.subsystem === "ANGLOPHONE" ? "en" : "fr",
    levelId: l.id, trackId: st.trackId, order: l.order, curriculumId: l.curriculumId, levelName: l.name,
  };
}
/** L'élève, une fois son droit vérifié : appelé par tout ce qui montre ou calcule quelque chose. */
async function allowed(userId: string): Promise<Who> {
  const w = await who(userId);
  await requireBenefit(userId, "epreuve", w.lang);
  return w;
}
export const canUse = (userId: string) => hasBenefit(system("droits d'accès de l'élève connecté"), userId, "epreuve");
const notYours = (l: Lang) => new LearningError(403, say(l, "Cette épreuve n'est pas la tienne, ou elle a été supprimée.", "This paper is not yours, or it was deleted."));

// ───────── déposer, lire, corriger, supprimer ─────────

export type PaperCard = { id: string; title: string; subject: string; createdAt: Date; questions: number; ready: number };
/** Accueil de la fonction. Sans l'abonnement, l'élève voit encore ses épreuves et peut les supprimer. */
export async function paperList(userId: string): Promise<{ open: boolean; lang: Lang; level: string; subjects: Matiere[]; papers: PaperCard[] }> {
  const [w, open] = await Promise.all([who(userId), canUse(userId)]);
  const rows = await asUser(userId, (tx) => tx.examPaper.findMany({ where: { studentId: userId }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, subjectCode: true, createdAt: true, questions: { select: { understoodAt: true, skill: true } } } }));
  return {
    open, lang: w.lang, level: w.levelName, subjects: matieresDe(w.classe),
    papers: rows.map((r) => ({ id: r.id, title: r.title, subject: r.subjectCode, createdAt: r.createdAt, questions: r.questions.length, ready: r.questions.filter((q) => q.understoodAt).length })),
  };
}

const CONFIDENCE = { sur: "SURE", hesite: "UNSURE", inconnu: "UNKNOWN" } as const;
const rowOf = (a: QuestionAnalysee) => ({
  skill: a.candidats[0]?.competence ?? null, confidence: CONFIDENCE[a.avis], candidates: a.candidats.map((c) => c.competence),
  solution: a.corrige ? { competence: a.corrige.competence, reponse: a.corrige.reponse, etapes: a.corrige.etapes, partiel: a.corrige.partiel ?? false } : Prisma.DbNull,
});

export const NewPaper = z.object({
  title: z.string().trim().max(LIMITS.title), subject: z.enum(SUBJECTS), source: z.enum(["TEXT", "PDF", "PHOTO"]),
  text: z.string().min(1).max(MAX_TEXTE),
});
export async function createPaper(userId: string, input: z.infer<typeof NewPaper>, now = new Date()): Promise<string> {
  const w = await allowed(userId), text = propre(input.text);
  if (!matieresDe(w.classe).includes(input.subject)) throw new LearningError(422, say(w.lang, "Cette matière n'est pas encore ouverte dans ta classe.", "This subject is not open in your class yet."));
  const read = decouper(text).filter((q) => q.texte.trim());
  if (!read.length) throw new LearningError(422, say(w.lang, "Je n'ai trouvé aucune question. Vérifie que les numéros (1., 2., a)…) sont en début de ligne.", "I found no question. Check that the numbers (1., 2., a)…) start a line."));
  if (read.length > LIMITS.questions) throw new LearningError(422, say(w.lang, `${read.length} questions d'un coup, c'est trop : dépose une épreuve à la fois (${LIMITS.questions} questions au plus).`, `${read.length} questions at once is too many: add one paper at a time (${LIMITS.questions} questions at most).`));
  const found = analyserQuestions(read, { locale: w.lang, classe: w.classe, matiere: input.subject });
  return asUser(userId, async (tx) => {
    // deux dépôts lancés ensemble passent l'un après l'autre : les limites tiennent
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`epreuve:${userId}`}, 0))`;
    const total = await tx.examPaper.count({ where: { studentId: userId } });
    if (total >= LIMITS.papers) throw new LearningError(422, say(w.lang, `Tu as déjà ${LIMITS.papers} épreuves. Supprime celles dont tu n'as plus besoin.`, `You already have ${LIMITS.papers} papers. Delete the ones you no longer need.`));
    const today = await tx.examPaper.count({ where: { studentId: userId, createdAt: { gt: new Date(now.getTime() - 24 * 3600_000) } } });
    if (today >= LIMITS.perDay) throw new LearningError(422, say(w.lang, `${LIMITS.perDay} épreuves en un jour, c'est la limite. Travaille celles-ci, puis reviens demain.`, `${LIMITS.perDay} papers in one day is the limit. Work on these and come back tomorrow.`));
    const p = await tx.examPaper.create({
      select: { id: true },
      data: {
        studentId: userId, title: input.title || say(w.lang, "Mon épreuve", "My paper"), subjectCode: input.subject, lang: w.lang, curriculumCode: w.classe.curriculum, levelCode: w.classe.level, trackCode: w.classe.track,
        source: input.source, rawText: text, engineVersion: ENGINE_VERSION, answersAt: new Date(now.getTime() + ANSWERS_AFTER_MS), createdAt: now,
      },
    });
    await tx.examQuestion.createMany({ data: found.map((q, i) => ({ paperId: p.id, studentId: userId, position: i, exerciseIndex: q.exercice, label: q.repere.slice(0, 200), statement: q.enonce.slice(0, 20_000), body: q.texte.slice(0, 8000), points: q.points, ...rowOf(q) })) });
    return p.id;
  });
}

type Row = Prisma.ExamQuestionGetPayload<object>;
type PaperRow = Prisma.ExamPaperGetPayload<{ include: { questions: true } }>;
const classeOf = (p: { curriculumCode: string; levelCode: string; trackCode: string | null }): Classe => ({ curriculum: p.curriculumCode, level: p.levelCode, track: p.trackCode });
const readOf = (r: Pick<Row, "label" | "statement" | "body" | "points" | "exerciseIndex">): QuestionLue => ({ repere: r.label, enonce: r.statement, texte: r.body, points: r.points === null ? null : Number(r.points), exercice: r.exerciseIndex });

/** Reprend le calcul de toute l'épreuve : une question corrigée change parfois les suivantes. Le calcul se fait hors transaction. */
async function recompute(userId: string, paperId: string, l: Lang): Promise<void> {
  const p = await asUser(userId, (tx) => ownPaper(tx, userId, paperId, l)), rows = p.questions;
  const found = analyserQuestions(rows.map(readOf), { locale: p.lang as Lang, classe: classeOf(p), matiere: p.subjectCode as Matiere });
  await asUser(userId, async (tx) => {
    for (const [i, r] of rows.entries()) {
      const n = rowOf(found[i]!);
      // la leçon choisie par l'élève reste la sienne ; une question retirée entre-temps ne revient pas
      await tx.examQuestion.updateMany({ where: { id: r.id, studentId: userId }, data: r.confidence === "CHOSEN" ? { solution: n.solution, candidates: n.candidates } : n });
    }
    await tx.examPaper.updateMany({ where: { id: p.id, studentId: userId }, data: { engineVersion: ENGINE_VERSION } });
  });
}
async function ownPaper(tx: Tx, userId: string, paperId: string, l: Lang): Promise<PaperRow> {
  const p = isUuid(paperId) ? await tx.examPaper.findFirst({ where: { id: paperId, studentId: userId }, include: { questions: { orderBy: { position: "asc" } } } }) : null;
  if (!p) throw notYours(l);
  return p;
}
async function ownQuestion(tx: Tx, userId: string, questionId: string, l: Lang) {
  const q = isUuid(questionId) ? await tx.examQuestion.findFirst({ where: { id: questionId, studentId: userId }, include: { paper: true } }) : null;
  if (!q) throw notYours(l);
  return q;
}

export async function renamePaper(userId: string, paperId: string, title: string): Promise<void> {
  const w = await allowed(userId);
  await asUser(userId, async (tx) => { const p = await ownPaper(tx, userId, paperId, w.lang); await tx.examPaper.update({ where: { id: p.id }, data: { title } }); });
}
/** Suppression définitive, questions et épreuves blanches comprises. Reste possible sans abonnement. */
export async function deletePaper(userId: string, paperId: string): Promise<void> {
  const w = await who(userId);
  await asUser(userId, async (tx) => { const p = await ownPaper(tx, userId, paperId, w.lang); await tx.examPaper.delete({ where: { id: p.id } }); });
}
export async function editQuestion(userId: string, questionId: string, body: string, statement: string): Promise<void> {
  const w = await allowed(userId), text = propre(body), shared = propre(statement);
  if (!text) throw new LearningError(422, say(w.lang, "La question est vide.", "The question is empty."));
  const paperId = await asUser(userId, async (tx) => {
    const q = await ownQuestion(tx, userId, questionId, w.lang);
    await tx.examQuestion.update({ where: { id: q.id }, data: { body: text, understoodAt: null } });
    // l'énoncé est commun aux questions du même exercice : on le corrige une fois pour toutes
    if (shared !== q.statement) await tx.examQuestion.updateMany({ where: { paperId: q.paperId, studentId: userId, exerciseIndex: q.exerciseIndex, statement: q.statement }, data: { statement: shared } });
    return q.paperId;
  });
  await recompute(userId, paperId, w.lang);
}
export async function removeQuestion(userId: string, questionId: string): Promise<string> {
  const w = await allowed(userId);
  const paperId = await asUser(userId, async (tx) => {
    const q = await ownQuestion(tx, userId, questionId, w.lang);
    if ((await tx.examQuestion.count({ where: { paperId: q.paperId } })) < 2) throw new LearningError(422, say(w.lang, "C'est la dernière question : supprime plutôt l'épreuve.", "This is the last question: delete the paper instead."));
    await tx.examQuestion.delete({ where: { id: q.id } });
    return q.paperId;
  });
  await recompute(userId, paperId, w.lang);
  return paperId;
}
/** Une épreuve calculée par une version plus ancienne du moteur est reprise avant d'être montrée. */
async function refresh(userId: string, paperId: string, l: Lang): Promise<void> {
  const p = isUuid(paperId) ? await asUser(userId, (tx) => tx.examPaper.findFirst({ where: { id: paperId, studentId: userId }, select: { engineVersion: true } })) : null;
  if (p && p.engineVersion < ENGINE_VERSION) await recompute(userId, paperId, l);
}
/** L'élève dit de quelle leçon il s'agit : parmi celles de sa classe et des classes d'avant, dans la matière de l'épreuve. */
export async function chooseSkill(userId: string, questionId: string, skill: string): Promise<void> {
  const w = await allowed(userId);
  await asUser(userId, async (tx) => {
    const q = await ownQuestion(tx, userId, questionId, w.lang);
    if (!estCompetence(skill) || !competencesOuvertes(classeOf(q.paper), q.paper.subjectCode as Matiere).has(skill)) throw new LearningError(422, say(w.lang, "Cette leçon n'est pas au programme de ta classe.", "This lesson is not in your class programme."));
    await tx.examQuestion.update({ where: { id: q.id }, data: { skill, confidence: "CHOSEN", ...(q.skill === skill ? {} : { understoodAt: null }) } });
  });
}

// ───────── les cours et les exercices de P2 pour une leçon ─────────

type ExRow = Prisma.ExerciseGetPayload<{ include: { chapter: { select: { slug: true; title: true; academicLevelId: true; academicLevel: { select: { order: true; curriculumId: true; name: true } }; tracks: { select: { trackId: true } } } }; lesson: { select: { id: true; slug: true; title: true; status: true } } } }>;
/** Exercices publiés sur ces leçons : ceux de sa classe d'abord, puis la classe la plus proche en dessous, puis au-dessus. */
async function rowsFor(tx: Tx, w: Who, skills: readonly Competence[]): Promise<Map<Competence, ExRow[]>> {
  const keys = new Map(skills.map((c) => [c, generateursProches(c, w.lang)]));
  const all = await tx.exercise.findMany({
    where: { status: "PUBLISHED", generator: { in: [...new Set([...keys.values()].flat())] }, chapter: { status: "PUBLISHED" } }, orderBy: [{ difficulty: "asc" }, { id: "asc" }],
    include: { chapter: { select: { slug: true, title: true, academicLevelId: true, academicLevel: { select: { order: true, curriculumId: true, name: true } }, tracks: { select: { trackId: true } } } }, lesson: { select: { id: true, slug: true, title: true, status: true } } },
  });
  const rank = (r: ExRow) => {
    const l = r.chapter.academicLevel as ExRow["chapter"]["academicLevel"] | null;
    if (r.chapter.academicLevelId === w.levelId) return !r.chapter.tracks.length || r.chapter.tracks.some((t) => t.trackId === w.trackId) ? 0 : 1;
    if (!l) return 1000;
    return (l.curriculumId === w.curriculumId ? 0 : 200) + (l.order <= w.order ? 2 + w.order - l.order : 100 + l.order - w.order);
  };
  return new Map([...keys].map(([c, ks]) => {
    const mine = all.filter((r) => ks.includes(r.generator!)), best = Math.min(...mine.map(rank));
    return [c, mine.filter((r) => rank(r) === best)];
  }));
}
const pick = <T>(xs: readonly T[]): T => xs[randomInt(xs.length)]!;
const nearest = (rows: readonly ExRow[], d: number) => { const g = Math.min(...rows.map((r) => Math.abs(r.difficulty - d))); return rows.filter((r) => Math.abs(r.difficulty - d) === g); };
const newNonce = () => randomBytes(12).toString("base64url");

// ───────── la page de l'épreuve ─────────

export type QuestionLine = { id: string; label: string; body: string; points: number | null; exercise: number; skill: string | null; skillName: string | null; confidence: Row["confidence"]; answered: boolean; done: number; understood: boolean };
export type SkillPlan = { skill: string; name: string; questions: { id: string; label: string }[]; points: number; done: number; ready: boolean };
export type MockLine = { id: string; startedAt: Date; finishedAt: Date | null; score: number | null };
export type PaperView = { id: string; title: string; subject: string; lang: Lang; createdAt: Date; answersAt: Date; answersOpen: boolean; exercises: { statement: string; questions: QuestionLine[] }[]; plan: SkillPlan[]; mocks: MockLine[]; canMock: boolean };

const successes = async (tx: Tx, userId: string, ids: string[]) =>
  new Map((await tx.exerciseAttempt.groupBy({ by: ["contextId"], where: { studentId: userId, context: "PRACTICE", isCorrect: true, contextId: { in: ids } }, _count: { _all: true } })).map((r) => [r.contextId!, r._count._all]));

export async function paperView(userId: string, paperId: string, now = new Date()): Promise<PaperView> {
  const w = await allowed(userId);
  await refresh(userId, paperId, w.lang);
  return asUser(userId, async (tx) => {
    const p = await ownPaper(tx, userId, paperId, w.lang);
    const lang = p.lang as Lang, ok = await successes(tx, userId, p.questions.map((q) => q.id));
    const lines = p.questions.map((q): QuestionLine & { statement: string } => ({
      id: q.id, label: q.label, body: q.body, points: q.points === null ? null : Number(q.points), exercise: q.exerciseIndex, statement: q.statement, skill: q.skill, skillName: q.skill && estCompetence(q.skill) ? nomCompetence(q.skill, lang) : null,
      confidence: q.confidence, answered: q.solution !== null, done: Math.min(STEPS.length, ok.get(q.id) ?? 0), understood: q.understoodAt !== null,
    }));
    const groups: PaperView["exercises"] = [];
    for (const { statement, ...q } of lines) { const last = groups.at(-1); if (last && last.statement === statement && last.questions[0]!.exercise === q.exercise) last.questions.push(q); else groups.push({ statement, questions: [q] }); }
    const plan = new Map<string, SkillPlan>();
    for (const q of lines) {
      if (!q.skill || !q.skillName) continue;
      const s = plan.get(q.skill) ?? { skill: q.skill, name: q.skillName, questions: [], points: 0, done: 0, ready: false };
      s.questions.push({ id: q.id, label: q.label }); s.points += q.points ?? 0; s.done = Math.max(s.done, q.done); s.ready ||= q.understood;
      plan.set(q.skill, s);
    }
    const mocks = await tx.examMock.findMany({ where: { paperId: p.id, studentId: userId }, orderBy: { startedAt: "desc" }, take: 10, select: { id: true, startedAt: true, finishedAt: true, score: true } });
    const skills = [...plan.keys()].filter(estCompetence), rows = await rowsFor(tx, w, skills);
    return {
      id: p.id, title: p.title, subject: p.subjectCode, lang, createdAt: p.createdAt, answersAt: p.answersAt, answersOpen: now >= p.answersAt, exercises: groups,
      // d'abord ce qui pèse le plus dans l'épreuve et n'est pas encore prêt
      plan: [...plan.values()].sort((a, b) => Number(a.ready) - Number(b.ready) || b.points - a.points || b.questions.length - a.questions.length),
      mocks: mocks.map((m) => ({ ...m, score: m.score === null ? null : Number(m.score) })), canMock: lines.filter((q) => q.skill && estCompetence(q.skill) && rows.get(q.skill)?.length).length >= MOCK.min,
    };
  });
}

export type QuestionView = {
  paper: { id: string; title: string; subject: string; lang: Lang }; id: string; label: string; statement: string; body: string; points: number | null;
  skill: string | null; skillName: string | null; confidence: Row["confidence"]; candidates: { id: string; name: string }[]; allSkills: { id: string; name: string }[];
  /** Le corrigé, « wait » tant qu'il attend, ou rien si P2 ne sait pas calculer cette question. */
  answer: { answer: string; steps: string[]; partial: boolean } | "wait" | null; answersAt: Date;
  method: Methode | null; course: { title: string; chapter: string; level: string; explanation: Explanation; example: Example } | null;
  practice: { done: number; total: number; available: boolean }; reported: boolean; previous: string | null; next: string | null;
};
export async function questionView(userId: string, questionId: string, now = new Date()): Promise<QuestionView> {
  const w = await allowed(userId);
  await refresh(userId, (await asUser(userId, (tx) => ownQuestion(tx, userId, questionId, w.lang))).paperId, w.lang);
  return asUser(userId, async (tx) => {
    const q = await ownQuestion(tx, userId, questionId, w.lang);
    const lang = q.paper.lang as Lang, skill = q.skill && estCompetence(q.skill) ? q.skill : null, sol = Solution.safeParse(q.solution), cand = Candidates.safeParse(q.candidates);
    const rows = skill ? (await rowsFor(tx, w, [skill])).get(skill)! : [];
    const base = rows.find((r) => r.lesson?.status === "PUBLISHED" && r.generator === generateursProches(skill!, lang)[0]) ?? rows.find((r) => r.lesson?.status === "PUBLISHED");
    const lesson = base?.lesson ? await tx.lesson.findFirst({ where: { id: base.lesson.id, status: "PUBLISHED" }, select: { title: true, explanation: true, workedExample: true } }) : null;
    const ex = lesson && LessonExplanation.safeParse(lesson.explanation), we = lesson && WorkedExample.safeParse(lesson.workedExample);
    const around = await tx.examQuestion.findMany({ where: { paperId: q.paperId, studentId: userId }, orderBy: { position: "asc" }, select: { id: true } }), at = around.findIndex((x) => x.id === q.id);
    const open = competencesOuvertes(classeOf(q.paper), q.paper.subjectCode as Matiere), done = (await successes(tx, userId, [q.id])).get(q.id) ?? 0;
    return {
      paper: { id: q.paperId, title: q.paper.title, subject: q.paper.subjectCode, lang }, id: q.id, label: q.label, statement: q.statement, body: q.body, points: q.points === null ? null : Number(q.points),
      skill, skillName: skill ? nomCompetence(skill, lang) : null, confidence: q.confidence,
      candidates: (cand.success ? cand.data : []).filter(estCompetence).map((c) => ({ id: c, name: nomCompetence(c, lang) })),
      allSkills: [...open].sort((a, b) => a[1] - b[1]).map(([c]) => ({ id: c, name: nomCompetence(c, lang) })),
      answer: !sol.success ? null : now < q.paper.answersAt ? "wait" : { answer: sol.data.reponse, steps: sol.data.etapes, partial: sol.data.partiel ?? false }, answersAt: q.paper.answersAt,
      method: skill ? methode(skill, lang, 7 + q.position) : null,
      course: lesson && ex?.success && we?.success ? { title: lesson.title, chapter: base!.chapter.title, level: base!.chapter.academicLevelId === w.levelId ? "" : base!.chapter.academicLevel?.name ?? "", explanation: ex.data, example: we.data } : null,
      practice: { done: Math.min(done, STEPS.length), total: STEPS.length, available: rows.length > 0 },
      reported: (await tx.examQuestionReport.count({ where: { questionId: q.id, studentId: userId } })) > 0, previous: around[at - 1]?.id ?? null, next: around[at + 1]?.id ?? null,
    };
  });
}

// ───────── exercices du même genre ─────────

export type Practice = { exercise: ExerciseView; chapter: string; step: number; done: number; total: number };
/** Un exercice de P2 sur la leçon de la question, de plus en plus difficile à mesure que l'élève réussit. */
export async function startPractice(userId: string, questionId: string): Promise<Practice> {
  const w = await allowed(userId);
  const { rows, done } = await asUser(userId, async (tx) => {
    const q = await ownQuestion(tx, userId, questionId, w.lang);
    const rows = q.skill && estCompetence(q.skill) ? (await rowsFor(tx, w, [q.skill])).get(q.skill)! : [];
    const done = (await successes(tx, userId, [q.id])).get(q.id) ?? 0;
    if (done >= STEPS.length && !q.understoodAt) await tx.examQuestion.update({ where: { id: q.id }, data: { understoodAt: new Date() } });
    return { rows, done };
  });
  if (!rows.length) throw new LearningError(404, say(w.lang, "Pas encore d'exercice pour cette leçon.", "No exercise for this lesson yet."));
  const step = Math.min(done, STEPS.length - 1), near = nearest(rows, STEPS[step]!), base = near.filter((r) => !/^(?:cas|malin)-/.test(r.generator!));
  // on commence par l'exercice de base, puis les situations viennent varier
  const row = pick(step === 0 && base.length ? base : near), seed = randomInt(1, 2 ** 31), d = row.difficulty as Difficulty;
  const token = signTicket({ u: userId, e: row.id, ev: row.version, s: seed, d, c: "PRACTICE", x: questionId, n: newNonce() });
  return { exercise: viewOf(token, instanceOf(row, seed, d)), chapter: row.chapter.slug, step: step + 1, done: Math.min(done, STEPS.length), total: STEPS.length };
}

/** « Cette réponse me semble fausse » : seule la question part, et l'administration la lit. */
export async function reportAnswer(userId: string, questionId: string, comment: string): Promise<void> {
  const w = await allowed(userId);
  await asUser(userId, async (tx) => {
    const q = await ownQuestion(tx, userId, questionId, w.lang);
    if (await tx.examQuestionReport.count({ where: { questionId: q.id, studentId: userId } })) throw new LearningError(409, say(w.lang, "Tu as déjà signalé cette question. Merci !", "You already reported this question. Thank you!"));
    const s = Solution.safeParse(q.solution);
    await tx.examQuestionReport.create({ data: { studentId: userId, questionId: q.id, subjectCode: q.paper.subjectCode, levelCode: q.paper.levelCode, lang: q.paper.lang, statement: q.statement, body: q.body, skill: q.skill, givenAnswer: s.success ? s.data.reponse.slice(0, 1000) : null, comment: comment.trim() || null } });
  });
}

// ───────── épreuve blanche ─────────

const ticketOf = (userId: string, mockId: string, it: Item) => signTicket({ u: userId, e: it.e, ev: it.ev, s: it.s, d: it.d, c: "PRACTICE", x: mockId, n: it.n }, it.t);
/** Assemble une épreuve qui suit celle de l'élève : mêmes leçons, même poids, d'autres énoncés. */
export async function startMock(userId: string, paperId: string, now = new Date()): Promise<string> {
  const w = await allowed(userId);
  return asUser(userId, async (tx) => {
    const p = await ownPaper(tx, userId, paperId, w.lang);
    const open = await tx.examMock.findFirst({ where: { paperId: p.id, studentId: userId, finishedAt: null, startedAt: { gt: new Date(now.getTime() - MOCK.openMs) } }, orderBy: { startedAt: "desc" }, select: { id: true } });
    if (open) return open.id; // une épreuve commencée se reprend, elle ne se retire pas au sort
    const skills = [...new Set(p.questions.map((q) => q.skill).filter((s): s is Competence => !!s && estCompetence(s)))], rows = await rowsFor(tx, w, skills);
    let qs = p.questions.filter((q) => q.skill && rows.get(q.skill as Competence)?.length);
    if (qs.length < MOCK.min) throw new LearningError(422, say(w.lang, "Pas assez de leçons reconnues pour composer une épreuve blanche.", "Not enough recognised lessons to build a mock exam."));
    if (qs.length > MOCK.max) {
      // une question par leçon d'abord, puis les plus lourdes ; l'ordre de l'épreuve est gardé
      const first = qs.filter((q, i) => qs.findIndex((x) => x.skill === q.skill) === i), rest = qs.filter((q) => !first.includes(q)).sort((a, b) => Number(b.points ?? 0) - Number(a.points ?? 0));
      const kept = new Set([...first, ...rest].slice(0, MOCK.max)); qs = qs.filter((q) => kept.has(q));
    }
    const seen = new Map<string, number>();
    const items = qs.map((q): Item => {
      const n = seen.get(q.skill!) ?? 0; seen.set(q.skill!, n + 1);
      const row = pick(nearest(rows.get(q.skill as Competence)!, n ? 3 : 2));
      return { q: q.id, e: row.id, ev: row.version, s: randomInt(1, 2 ** 31), d: row.difficulty as Difficulty, n: newNonce(), t: now.getTime(), p: Number(q.points ?? 0) || 1 };
    });
    return (await tx.examMock.create({ select: { id: true }, data: { paperId: p.id, studentId: userId, items, durationMinutes: Math.max(15, items.length * MOCK.minutesEach), startedAt: now, createdAt: now } })).id;
  });
}

async function ownMock(tx: Tx, userId: string, mockId: string, l: Lang) {
  const m = isUuid(mockId) ? await tx.examMock.findFirst({ where: { id: mockId, studentId: userId }, include: { paper: { select: { id: true, title: true, lang: true } } } }) : null;
  if (!m) throw notYours(l);
  const items = z.array(Item).parse(m.items);
  const rows = new Map((await tx.exercise.findMany({ where: { id: { in: items.map((i) => i.e) }, status: "PUBLISHED" } })).map((r) => [r.id, r]));
  // un exercice retiré ou réécrit depuis sort de l'épreuve, il ne compte pas contre l'élève
  return { m, items: items.filter((i) => rows.get(i.e)?.version === i.ev).map((it) => ({ it, inst: instanceOf(rows.get(it.e)!, it.s, it.d), key: attemptIdFor(verifyTicketNow(userId, m.id, it)) })) };
}
/** Le billet d'une question d'épreuve blanche, relu à la date de son émission : la copie d'hier reste lisible. */
const verifyTicketNow = (userId: string, mockId: string, it: Item) => verifyTicket(ticketOf(userId, mockId, it), userId, it.t)!;

export type MockResult = { exercise: ExerciseView; skill: string | null; question: string; correct: boolean; score: number; points: number; answered: boolean; solution: string[] };
export type MockView = { id: string; paper: { id: string; title: string; lang: Lang }; startedAt: Date; minutes: number } & ({ finished: false; expired: boolean; items: { exercise: ExerciseView; points: number }[] } | { finished: true; score: number; results: MockResult[] });
export async function mockView(userId: string, mockId: string, now = new Date()): Promise<MockView> {
  const w = await allowed(userId);
  return asUser(userId, async (tx) => {
    const { m, items } = await ownMock(tx, userId, mockId, w.lang), head = { id: m.id, paper: { id: m.paper.id, title: m.paper.title, lang: m.paper.lang as Lang }, startedAt: m.startedAt, minutes: m.durationMinutes };
    // pas de jeton dans la page : une copie se corrige en une fois, à la fin
    if (!m.finishedAt) return { ...head, finished: false as const, expired: now.getTime() - m.startedAt.getTime() > MOCK.openMs, items: items.map(({ it, inst }, i) => ({ exercise: { ...viewOf(String(i), inst), hints: [] }, points: it.p })) };
    const at = new Map((await tx.exerciseAttempt.findMany({ where: { studentId: userId, contextId: m.id }, select: { clientAttemptId: true, score: true, isCorrect: true } })).map((a) => [a.clientAttemptId, a]));
    const names = new Map((await tx.examQuestion.findMany({ where: { id: { in: items.map((x) => x.it.q) }, studentId: userId }, select: { id: true, skill: true } })).map((q) => [q.id, q.skill]));
    return {
      ...head, finished: true as const, score: Number(m.score ?? 0),
      results: items.map(({ it, inst, key }, i) => { const a = at.get(key), k = names.get(it.q); return { exercise: { ...viewOf(String(i), inst), hints: [] }, skill: k && estCompetence(k) ? nomCompetence(k, m.paper.lang as Lang) : null, question: names.has(it.q) ? it.q : "", correct: a?.isCorrect ?? false, score: Number(a?.score ?? 0), points: it.p, answered: !!a, solution: inst.solution }; }),
    };
  });
}

/** Corrige la copie. Une réponse illisible est signalée avant que quoi que ce soit ne soit noté. */
export async function finishMock(userId: string, mockId: string, answers: Record<string, unknown>, durationMs: number, now = new Date()): Promise<{ unreadable: Record<string, string> } | { score: number }> {
  const w = await allowed(userId);
  const { m, items } = await asUser(userId, (tx) => ownMock(tx, userId, mockId, w.lang));
  if (m.finishedAt) return { score: Number(m.score ?? 0) };
  if (now.getTime() - m.startedAt.getTime() > MOCK.openMs) throw new LearningError(409, say(w.lang, "Cette épreuve blanche date de plus d'un jour. Commence-en une nouvelle.", "This mock exam is more than a day old. Start a new one."));
  const given = items.map((x, i) => ({ ...x, i, answer: answers[String(i)] })).filter((x) => x.answer !== undefined && x.answer !== null);
  const unreadable = Object.fromEntries(given.flatMap((x) => { const r = grade(x.inst.spec, x.answer, x.inst.lang); return r.status === "unreadable" ? [[String(x.i), r.message]] : []; }));
  if (Object.keys(unreadable).length) return { unreadable };
  for (const x of given) {
    // déjà notée lors d'un premier envoi interrompu, ou exercice retiré à l'instant : on passe à la suivante
    try { await submitExercise(userId, ticketOf(userId, m.id, x.it), x.answer, 0, given.length ? Math.floor(durationMs / given.length) : 0, "epreuve-blanche"); }
    catch (e) { if (!(e instanceof LearningError && (e.status === 409 || e.status === 403 || e.status === 404))) throw e; }
  }
  return asUser(userId, async (tx) => {
    const at = new Map((await tx.exerciseAttempt.findMany({ where: { studentId: userId, contextId: m.id }, select: { clientAttemptId: true, score: true } })).map((a) => [a.clientAttemptId, Number(a.score)]));
    const total = items.reduce((s, x) => s + x.it.p, 0), got = items.reduce((s, x) => s + x.it.p * (at.get(x.key) ?? 0), 0), score = total ? Math.round((got / total) * 80) / 4 : 0;
    await tx.examMock.updateMany({ where: { id: m.id, studentId: userId, finishedAt: null }, data: { finishedAt: new Date(), score } });
    return { score };
  });
}

// ───────── administration ─────────

export type ReportRow = { id: string; subject: string; level: string; statement: string; body: string; skill: string | null; answer: string | null; comment: string | null; createdAt: Date };
export async function openReports(adminId: string): Promise<ReportRow[]> {
  const rows = await asUser(adminId, (tx) => tx.examQuestionReport.findMany({ where: { resolvedAt: null }, orderBy: { createdAt: "asc" }, take: 100 }));
  return rows.map((r) => ({ id: r.id, subject: r.subjectCode, level: r.levelCode, statement: r.statement, body: r.body, skill: r.skill && estCompetence(r.skill) ? nomCompetence(r.skill, r.lang as Lang) : r.skill, answer: r.givenAnswer, comment: r.comment, createdAt: r.createdAt }));
}
export async function resolveReport(adminId: string, id: string): Promise<void> {
  const { count } = await asUser(adminId, (tx) => tx.examQuestionReport.updateMany({ where: { id, resolvedAt: null }, data: { resolvedAt: new Date() } }));
  if (!count) throw new LearningError(404, "Signalement introuvable ou déjà traité.");
}
