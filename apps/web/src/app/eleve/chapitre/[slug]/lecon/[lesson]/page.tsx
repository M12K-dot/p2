import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { BenefitLockedError, LearningError, lessonPage, startLessonExercise } from "@/server/learning/service";
import { Alert } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { LessonContent } from "@/components/learning/lesson-content";
import { ExercisePlayer } from "@/components/learning/exercise-player";
import { FlashDeck } from "@/components/memo/flash-deck";
import { MemoTips } from "@/components/memo/memo-skill";
import { lessonMemo } from "@/server/memo/service";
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
  let exercise: Awaited<ReturnType<typeof startLessonExercise>> | null = null, locked = "";
  try {
    exercise = await startLessonExercise(s.user.id, slug, lessonSlug);
  } catch (e) {
    // Exercices réservés aux abonnés : la leçon reste lisible, sans exercice.
    if (e instanceof BenefitLockedError) locked = e.message;
    // Offre gratuite épuisée pour aujourd'hui : la leçon reste lisible ailleurs, pas de nouvel exercice.
    else if (e instanceof LearningError && e.status === 402) {
      return (
        <div className="space-y-4">
          <Alert tone="attention" title={t.quotaTitle}>{e.message}</Alert>
          <Link href={`/eleve/chapitre/${slug}`} className={buttonClass("primaire")}>{t.backToChapter}</Link>
        </div>
      );
    } else throw e;
  }
  const { lesson, state } = page;
  const memo = await lessonMemo(s.user.id, lesson.id); // leçon déjà contrôlée : ouverte pour cet élève
  const index = state.lessons.findIndex((l) => l.id === lesson.id);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Link href={`/eleve/chapitre/${slug}`} className="text-sm font-semibold text-ndop-600 hover:underline">← {state.chapter.title}</Link>
        <p className="font-display text-sm font-bold uppercase tracking-[0.16em] text-laterite-600">{t.step(index + 1, state.lessons.length)}</p>
        <h1 className="text-4xl font-extrabold">{lesson.title}</h1>
      </header>

      <LessonContent explanation={page.explanation} example={page.workedExample} t={t} />

      {memo.skills.length ? (
        <section aria-labelledby="retenir" lang={memo.lang} className="grid gap-6 rounded-[var(--radius-card)] border-2 border-soleil-300 bg-soleil-100/40 p-5 sm:p-6 lg:grid-cols-2">
          <div className="space-y-4">
            <h2 id="retenir" className="text-2xl font-bold">{tt.memo.lessonTitle}</h2>
            {memo.skills.map((k) => <MemoTips key={k.id} tips={k.tips} />)}
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-bold">{tt.memo.lessonCards}</h3>
            <FlashDeck compact userId={s.user.id} cards={memo.skills.flatMap((k) => k.cards)} />
          </div>
        </section>
      ) : null}

      <section aria-labelledby="entrainement" className="space-y-3">
        <h2 id="entrainement" className="text-2xl font-bold">{t.yourTurn}</h2>
        {exercise ? <><p className="text-encre-2">{t.yourTurnText(lesson.needed)}</p>
        <ExercisePlayer
          chapter={slug} lesson={lessonSlug} initial={exercise}
          progress={{ correct: lesson.correct, needed: lesson.needed, completed: lesson.status === "COMPLETED" }}
          nextLesson={page.next ? { slug: page.next.slug, title: page.next.title } : null}
        />
        <noscript><Alert tone="attention">{t.noJs}</Alert></noscript></> : <Alert tone="attention" title={t.planTitle}>{locked}</Alert>}
      </section>
    </div>
  );
}
