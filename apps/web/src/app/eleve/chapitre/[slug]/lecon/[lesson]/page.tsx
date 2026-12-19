import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { LearningError, lessonPage, startLessonExercise } from "@/server/learning/service";
import { Alert } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { LessonContent } from "@/components/learning/lesson-content";
import { ExercisePlayer } from "@/components/learning/exercise-player";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

export default async function LeconPage({ params }: { params: Promise<{ slug: string; lesson: string }> }) {
  const { slug, lesson: lessonSlug } = await params;
  const s = await requireUser({ roles: ["STUDENT"] });
  const { t: tt } = await getT();
  const t = tt.lesson;
  let page: Awaited<ReturnType<typeof lessonPage>>;
  try {
    page = await lessonPage(s.user.id, slug, lessonSlug);
  } catch (e) {
    if (e instanceof LearningError && e.status === 404) notFound();
    if (e instanceof LearningError && e.status === 403) {
      return (
        <div className="space-y-4">
          <Alert tone="attention" title={t.lockedTitle}>{e.message}</Alert>
          <Link href={`/eleve/chapitre/${slug}`} className={buttonClass("primaire")}>{t.backToChapter}</Link>
        </div>
      );
    }
    throw e;
  }
  let exercise: Awaited<ReturnType<typeof startLessonExercise>>;
  try {
    exercise = await startLessonExercise(s.user.id, slug, lessonSlug);
  } catch (e) {
    // Offre gratuite épuisée pour aujourd'hui : la leçon reste lisible ailleurs, pas de nouvel exercice.
    if (e instanceof LearningError && e.status === 402) {
      return (
        <div className="space-y-4">
          <Alert tone="attention" title={t.quotaTitle}>{e.message}</Alert>
          <Link href={`/eleve/chapitre/${slug}`} className={buttonClass("primaire")}>{t.backToChapter}</Link>
        </div>
      );
    }
    throw e;
  }
  const { lesson, state } = page;
  const index = state.lessons.findIndex((l) => l.id === lesson.id);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Link href={`/eleve/chapitre/${slug}`} className="text-sm font-semibold text-ndop-600 hover:underline">← {state.chapter.title}</Link>
        <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-laterite-600">{t.step(index + 1, state.lessons.length)}</p>
        <h1 className="text-4xl font-extrabold">{lesson.title}</h1>
      </header>

      <LessonContent explanation={page.explanation} example={page.workedExample} t={t} />

      <section aria-labelledby="entrainement" className="space-y-3">
        <h2 id="entrainement" className="text-2xl font-bold">{t.yourTurn}</h2>
        <p className="text-encre-2">{t.yourTurnText(lesson.needed)}</p>
        <ExercisePlayer
          chapter={slug} lesson={lessonSlug} initial={exercise}
          progress={{ correct: lesson.correct, needed: lesson.needed, completed: lesson.status === "COMPLETED" }}
          nextLesson={page.next ? { slug: page.next.slug, title: page.next.title } : null}
        />
        <noscript><Alert tone="attention">{t.noJs}</Alert></noscript>
      </section>
    </div>
  );
}
