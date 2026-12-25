"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { newExerciseAction, submitExerciseAction } from "@/app/actions/learning";
import type { Correction, ExerciseView } from "@/server/learning/service";
import { Alert, Badge } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues } from "./question-fields";
import { ActionBar } from "./action-bar";
import { CorrectionView, Mark, reviewedOf } from "./correction";
import { HintButton, HintList } from "./hints";
import { RewardsSummary } from "@/components/game/rewards-summary";
import { useT } from "@/i18n/client";
import { enqueue, isNetworkError } from "@/lib/offline-queue";
import { drawn, showCorrection } from "@/lib/show-correction";


export function ExercisePlayer({ chapter, lesson, initial, progress, nextLesson }: {
  chapter: string; lesson: string; initial: ExerciseView;
  progress: { correct: number; needed: number; completed: boolean };
  nextLesson: { slug: string; title: string } | null;
}) {
  const router = useRouter();
  const all = useT(), t = all.player;
  const [ex, setEx] = useState(initial);
  const [values, setValues] = useState(() => initialValues(initial));
  const [hints, setHints] = useState(0);
  const [result, setResult] = useState<Correction | null>(null);
  const [unreadable, setUnreadable] = useState<string | null>(null);
  const [error, setError] = useState<{ msg: string; reload?: boolean } | null>(null);
  const [missing, setMissing] = useState(false);
  const [savedOffline, setSavedOffline] = useState(false);
  const [prog, setProg] = useState(progress);
  const [pending, start] = useTransition();
  const startedAt = useRef(Date.now());
  const top = useRef<HTMLDivElement>(null);
  // le bon schéma se dessine sur le plateau : on y ramène l'élève, sinon la barre du bas ou le défilement le lui cache
  useEffect(() => { if (result && drawn(result.review)) showCorrection(top.current, null, result.review); }, [result]);

  const load = (next: ExerciseView) => {
    setEx(next); setValues(initialValues(next)); setHints(0); setResult(null); setUnreadable(null); setError(null); setMissing(false); setSavedOffline(false);
    startedAt.current = Date.now();
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const filled = allFilled(ex, values);

  const submit = () => {
    if (!filled) { setMissing(true); return; }
    setMissing(false); setUnreadable(null); setError(null);
    start(async () => {
      const input = { chapter, token: ex.token, answer: answerOf(ex, values), hintsUsed: hints, durationMs: Date.now() - startedAt.current };
      let r: Awaited<ReturnType<typeof submitExerciseAction>>;
      try {
        r = await submitExerciseAction(input);
      } catch (e) {
        // Réseau coupé : la réponse reste sur le téléphone et part dès le retour du réseau.
        if (isNetworkError(e) && enqueue({ ...input, lesson, savedAt: Date.now() })) { setSavedOffline(true); return; }
        setError({ msg: t.networkError }); return;
      }
      if (!r.ok) { setError({ msg: r.error, reload: r.reload }); return; }
      if ("unreadable" in r) { setUnreadable(r.unreadable); return; }
      setResult(r.correction);
      if (r.correction.lesson) setProg({ correct: r.correction.lesson.correct, needed: r.correction.lesson.needed, completed: prog.completed || r.correction.lesson.completedNow });
    });
  };

  const similar = () => {
    if (result?.next) return load(result.next);
    start(async () => {
      const r = await newExerciseAction(chapter, lesson);
      if (r.ok) load(r.exercise); else setError({ msg: r.error, reload: r.reload });
    });
  };

  const locked = pending || result !== null || savedOffline;
  const partLabels = ex.parts ? Object.fromEntries(ex.parts.map((p) => [p.id, p.label])) : undefined;

  return (
    <div ref={top} className="scroll-mt-24 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge tone="ndop">{t.level[ex.difficulty as 1 | 2 | 3]}</Badge>
          {prog.completed ? <Badge tone="kola">{t.lessonDone}</Badge> : null}
        </div>
        <div className="min-w-48 flex-1 sm:max-w-64" aria-label={t.progressAria(prog.correct, prog.needed)}>
          <div className="flex justify-between text-xs font-semibold text-encre-3"><span>{t.correctAnswers}</span><span className="tabular-nums">{Math.min(prog.correct, prog.needed)} / {prog.needed}</span></div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-craie-2">
            <div className="h-full rounded-full bg-kola-500 transition-[width] duration-500" style={{ width: `${Math.min(100, (prog.correct / prog.needed) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="rounded-[var(--radius-card)] border border-trait bg-white p-5 shadow-[var(--shadow-relief)]">
        <QuestionText q={ex} />

        <form id="exercice" className="mt-5 space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
          <QuestionFields key={ex.token} q={ex} values={values} onChange={setValues} disabled={locked} reviewed={reviewedOf(result?.verdict, result?.review)} />

          {missing && !filled ? <Alert tone="attention">{t.fillAll}</Alert> : null}
          {unreadable ? <Alert tone="attention" title={t.unreadableTitle}>{unreadable} {t.unreadableText}</Alert> : null}
          {error ? (
            <Alert tone="erreur">
              {error.msg}{" "}
              {error.reload ? <button type="button" className="font-semibold underline" onClick={() => router.refresh()}>{t.reload}</button> : null}
            </Alert>
          ) : null}

          {savedOffline ? <Alert tone="info" title={t.offlineTitle}>{t.offlineText}</Alert> : null}
        </form>

        <HintList hints={ex.hints} shown={hints} note={t.hintNote} />
      </div>

      {result ? (
        <div className="space-y-4" aria-live="polite">
          <CorrectionView cards={ex.layout === "pairs" || ex.layout === "memory"} verdict={result.verdict} solution={result.solution} review={result.review} partLabels={partLabels} />
          {result.masteryReasons.length ? (
            <div className="rounded-2xl bg-ndop-50 px-4 py-3 text-sm text-ndop-800">
              <p className="font-semibold">{t.whyTitle}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">{result.masteryReasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </div>
          ) : null}
          <RewardsSummary rewards={result.rewards} />
          {result.lesson?.completedNow ? (
            <Alert tone="succes" title={t.lessonDoneTitle}>
              {t.lessonDoneText(result.lesson.needed)} {nextLesson ? t.nextOpen(nextLesson.title) : t.lastLesson}
            </Alert>
          ) : null}
          {result.quotaReached ? <Alert tone="attention" title={t.quotaTitle}>{result.quotaReached}</Alert> : null}
          <Link href={`/eleve/chapitre/${chapter}`} className={buttonClass("discret", "sm")}>{t.backToChapter}</Link>
        </div>
      ) : null}

      {savedOffline ? null : (
        <ActionBar tone={!result ? "libre" : result.verdict.correct ? "juste" : result.verdict.score > 0 ? "presque" : "faux"}>
          {result ? (
            <>
              <span className="flex min-w-0 flex-1 items-center gap-2 font-display font-bold"><Mark correct={result.verdict.correct} score={result.verdict.score} size={30} />{result.verdict.correct ? all.correction.right : result.verdict.score > 0 ? all.correction.partialShort : all.correction.wrong}</span>
              {result.quotaReached ? null : <Button type="button" data-suite variant={prog.completed && nextLesson ? "contour" : "primaire"} onClick={similar} disabled={pending}>{pending ? t.preparing : t.similar}</Button>}
              {prog.completed && nextLesson ? <Link href={`/eleve/chapitre/${chapter}/lecon/${nextLesson.slug}`} className={buttonClass("soleil")}>{t.nextLesson}</Link> : null}
            </>
          ) : (
            <>
              <Button type="submit" form="exercice" disabled={pending} aria-busy={pending} className="whitespace-nowrap max-sm:flex-1">{pending ? t.checking : t.submit}</Button>
              <HintButton used={hints} total={ex.hints.length} onClick={() => setHints((h) => h + 1)} disabled={pending} />
            </>
          )}
        </ActionBar>
      )}
    </div>
  );
}
