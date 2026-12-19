"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { newExerciseAction, submitExerciseAction } from "@/app/actions/learning";
import type { Correction, ExerciseView } from "@/server/learning/service";
import { Alert, Badge } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
import { AnswerInput, emptyValue, isFilled, type InputKind, type PartValue } from "./answer-input";
import { CorrectionView } from "./correction";
import { RewardsSummary } from "@/components/game/rewards-summary";
import { useT } from "@/i18n/client";
import { enqueue, isNetworkError } from "@/lib/offline-queue";


function initialValues(ex: ExerciseView): Record<string, PartValue> {
  if (ex.parts) return Object.fromEntries(ex.parts.map((p) => [p.id, emptyValue(p.input)]));
  return { _: emptyValue(ex.input) };
}

export function ExercisePlayer({ chapter, lesson, initial, progress, nextLesson }: {
  chapter: string; lesson: string; initial: ExerciseView;
  progress: { correct: number; needed: number; completed: boolean };
  nextLesson: { slug: string; title: string } | null;
}) {
  const router = useRouter();
  const t = useT().player;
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

  const load = (next: ExerciseView) => {
    setEx(next); setValues(initialValues(next)); setHints(0); setResult(null); setUnreadable(null); setError(null); setMissing(false); setSavedOffline(false);
    startedAt.current = Date.now();
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const answer = () => (ex.parts ? values : values._);
  const filled = ex.parts ? ex.parts.every((p) => isFilled(p.input, values[p.id]!)) : isFilled(ex.input, values._!);

  const submit = () => {
    if (!filled) { setMissing(true); return; }
    setMissing(false); setUnreadable(null); setError(null);
    start(async () => {
      const input = { chapter, token: ex.token, answer: answer(), hintsUsed: hints, durationMs: Date.now() - startedAt.current };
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
        <p className="text-[1.05rem] leading-relaxed">{ex.statement}</p>
        <p className="mt-2 font-semibold">{ex.question}</p>

        <form className="mt-5 space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
          {ex.parts ? ex.parts.map((p, i) => (
            <div key={p.id} className="rounded-2xl bg-craie p-4">
              <AnswerInput kind={p.input as InputKind} label={`${i + 1}. ${p.label}`} value={values[p.id]!} disabled={locked} choices={p.choices}
                onChange={(v) => setValues((s) => ({ ...s, [p.id]: v }))} />
            </div>
          )) : (
            <AnswerInput kind={ex.input as InputKind} label={t.yourAnswer} value={values._!} disabled={locked} choices={ex.choices}
              onChange={(v) => setValues({ _: v })} />
          )}

          {missing ? <Alert tone="attention">{t.fillAll}</Alert> : null}
          {unreadable ? <Alert tone="attention" title={t.unreadableTitle}>{unreadable} {t.unreadableText}</Alert> : null}
          {error ? (
            <Alert tone="erreur">
              {error.msg}{" "}
              {error.reload ? <button type="button" className="font-semibold underline" onClick={() => router.refresh()}>{t.reload}</button> : null}
            </Alert>
          ) : null}

          {savedOffline ? <Alert tone="info" title={t.offlineTitle}>{t.offlineText}</Alert> : null}
          {result || savedOffline ? null : (
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={pending} aria-busy={pending}>{pending ? t.checking : t.submit}</Button>
              {hints < ex.hints.length ? (
                <Button type="button" variant="discret" onClick={() => setHints((h) => h + 1)}>
                  {hints === 0 ? t.hint : t.moreHint} {t.hintsLeft(ex.hints.length - hints)}
                </Button>
              ) : null}
            </div>
          )}
        </form>

        {hints > 0 ? (
          <ol className="mt-4 space-y-2" aria-label={t.hints}>
            {ex.hints.slice(0, hints).map((h, i) => (
              <li key={i} className="rounded-2xl border-2 border-dashed border-soleil-300 bg-soleil-100/50 px-4 py-2.5 text-[0.95rem]">
                <span className="font-semibold text-soleil-700">{t.hintN(i + 1)}</span>{h}
              </li>
            ))}
            <li className="text-xs text-encre-3">{t.hintNote}</li>
          </ol>
        ) : null}
      </div>

      {result ? (
        <div className="space-y-4" aria-live="polite">
          <CorrectionView verdict={result.verdict} solution={result.solution} partLabels={partLabels} />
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
          <div className="flex flex-wrap gap-3">
            {result.quotaReached ? null : <Button type="button" onClick={similar} disabled={pending}>{pending ? t.preparing : t.similar}</Button>}
            {prog.completed && nextLesson ? <Link href={`/eleve/chapitre/${chapter}/lecon/${nextLesson.slug}`} className={buttonClass("soleil")}>{t.nextLesson}</Link> : null}
            <Link href={`/eleve/chapitre/${chapter}`} className={buttonClass("contour")}>{t.backToChapter}</Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
