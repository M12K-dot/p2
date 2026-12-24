/**
 * Synthèse de progression d'un élève, pour son parent, son enseignant ou le
 * responsable de son établissement. Le droit est vérifié avant tout accès
 * (anti-IDOR) ; la lecture se fait ensuite avec les droits du lecteur, donc
 * sous RLS (second filet).
 */
import type { Tx } from "@p2/db";
import { asUser } from "@/server/db";
import { assertCanViewStudent, type Actor } from "@/server/authz";
import { system } from "@/server/db";

export type StudentProgress = Awaited<ReturnType<typeof studentProgress>>;

export async function studentProgress(actor: Actor, studentId: string) {
  await assertCanViewStudent(system("contrôle d'accès à un élève"), actor, studentId);
  return asUser(actor.id, (tx) => load(tx, studentId));
}

async function load(tx: Tx, studentId: string) {
  const st = await tx.student.findUnique({
    where: { userId: studentId },
    select: {
      userId: true, pseudonym: true, level: true, xpTotal: true, currentStreak: true, longestStreak: true, lastActivityDate: true,
      consentStatus: true, academicLevelId: true, trackId: true,
      academicLevel: { select: { name: true } }, track: { select: { code: true } },
    },
  });
  if (!st) return null;
  // Nom lu dans user_profiles (lisible du parent ou de l'enseignant sous RLS), jamais dans users.
  const profile = await tx.userProfile.findUnique({ where: { userId: studentId }, select: { displayName: true } });
  const chapters = st.academicLevelId ? await tx.chapter.findMany({
    where: {
      // les cartes mémo, les défis et le boss n'ont pas de leçon : ils se suivent dans l'arène de l'élève
      status: "PUBLISHED", lessons: { some: { status: "PUBLISHED" } }, academicLevelId: st.academicLevelId,
      OR: [{ tracks: { none: {} } }, ...(st.trackId ? [{ tracks: { some: { trackId: st.trackId } } }] : [])],
    },
    orderBy: [{ subject: { name: "asc" } }, { order: "asc" }],
    select: {
      id: true, title: true, subject: { select: { name: true } },
      lessons: { where: { status: "PUBLISHED" }, select: { id: true } },
      skills: { select: { id: true } },
    },
  }) : [];
  const lessonIds = chapters.flatMap((c) => c.lessons.map((l) => l.id));
  const skillIds = chapters.flatMap((c) => c.skills.map((s) => s.id));
  const [done, mastery, attempts, week] = await Promise.all([
    tx.lessonProgress.findMany({ where: { studentId, status: "COMPLETED", lessonId: { in: lessonIds } }, select: { lessonId: true } }),
    tx.learningProgress.findMany({ where: { studentId, skillId: { in: skillIds } }, select: { skillId: true, mastery: true, status: true } }),
    tx.exerciseAttempt.findMany({
      where: { studentId }, orderBy: { createdAt: "desc" }, take: 10,
      select: { createdAt: true, isCorrect: true, exerciseId: true },
    }),
    tx.exerciseAttempt.groupBy({ by: ["isCorrect"], where: { studentId, createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) } }, _count: { _all: true } }),
  ]);
  // Exercices lus à part : un exercice archivé n'est plus visible sous RLS.
  const exercises = await tx.exercise.findMany({
    where: { id: { in: [...new Set(attempts.map((a) => a.exerciseId))] } }, select: { id: true, lesson: { select: { title: true } } },
  });
  const lessonOf = new Map(exercises.map((e) => [e.id, e.lesson?.title ?? null]));
  const completed = new Set(done.map((d) => d.lessonId));
  const m = new Map(mastery.map((x) => [x.skillId, x]));
  return {
    id: st.userId,
    name: profile?.displayName ?? st.pseudonym,
    pseudonym: st.pseudonym,
    className: st.academicLevel?.name ?? null,
    track: st.track?.code ?? null,
    level: st.level, xp: st.xpTotal, streak: st.currentStreak, bestStreak: st.longestStreak, lastActivity: st.lastActivityDate,
    consent: st.consentStatus,
    chapters: chapters.map((c) => {
      const skills = c.skills.map((s) => m.get(s.id));
      const mastered = skills.filter((s) => s?.status === "MASTERED").length;
      return {
        id: c.id, title: c.title, subject: c.subject.name,
        lessons: c.lessons.length, completed: c.lessons.filter((l) => completed.has(l.id)).length,
        skills: c.skills.length, mastered,
        mastery: c.skills.length ? skills.reduce((n, s) => n + Number(s?.mastery ?? 0), 0) / c.skills.length : 0,
      };
    }),
    week: {
      attempts: week.reduce((n, g) => n + g._count._all, 0),
      correct: week.find((g) => g.isCorrect)?._count._all ?? 0,
    },
    recent: attempts.map((a) => ({ at: a.createdAt, correct: a.isCorrect, lesson: lessonOf.get(a.exerciseId) ?? null })),
  };
}
