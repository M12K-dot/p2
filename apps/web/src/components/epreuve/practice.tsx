"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { startPracticeAction } from "@/app/actions/epreuve";
import { submitExerciseAction } from "@/app/actions/learning";
import { RewardsSummary } from "@/components/game/rewards-summary";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues, type Values } from "@/components/learning/question-fields";
import { Button } from "@/components/ui/button";
import { Alert, Card } from "@/components/ui/card";
import { Gauge } from "@/components/ui/gauge";
import { useT } from "@/i18n/client";
import { drawn, showCorrection } from "@/lib/show-correction";
import type { Practice } from "@/server/epreuve/service";
import type { Correction } from "@/server/learning/service";

/** Exercices du même genre que la question, un à la fois, corrigés par le serveur. */
export function PracticePlayer({ questionId, done, total }: { questionId: string; done: number; total: number }) {
  const t = useT().epreuve, router = useRouter(), [run, setRun] = useState<Practice | null>(null), [error, setError] = useState<string | null>(null), [ready, setReady] = useState(false), [pending, start] = useTransition();
  const load = () => { setError(null); start(async () => {
    try {
      const r = await startPracticeAction(questionId);
      if (!r.ok) { setError(r.error); return; }
      const justReady = r.practice.done >= total && (run?.done ?? done) < total;
      setReady(justReady); setRun(r.practice);
      if (justReady) router.refresh();
    } catch { setError(t.errors.network); }
  }); };
  const now = run?.done ?? done;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3"><Gauge value={now} max={total} tone="juste" className="w-40" /><span className="font-semibold tabular-nums">{t.paper.done(now, total)}</span></div>
      {ready ? <Alert tone="succes" title={t.practice.ready}>{t.practice.readyText}</Alert> : null}
      {error ? <Alert tone="attention">{error}</Alert> : null}
      {run && !ready ? <Exercise key={run.exercise.token} run={run} loading={pending} onNext={load} /> : (
        <Button type="button" size="lg" data-exercices disabled={pending} aria-busy={pending} onClick={() => (ready ? setReady(false) : load())}>{pending ? t.practice.loading : now >= total ? t.practice.more : t.question.start}</Button>
      )}
    </div>
  );
}

function Exercise({ run, loading, onNext }: { run: Practice; loading: boolean; onNext: () => void }) {
  const all = useT(), t = all.epreuve.practice, ex = run.exercise;
  const [values, setValues] = useState<Values>(() => initialValues(ex)), [hints, setHints] = useState(0), [result, setResult] = useState<Correction | null>(null), [note, setNote] = useState<string | null>(null), [dead, setDead] = useState(false), [pending, start] = useTransition();
  const startedAt = useRef(Date.now()), panel = useRef<HTMLDivElement>(null);
  useEffect(() => { if (result && drawn(result.review)) showCorrection(panel.current, null, result.review); }, [result]);
  const submit = () => {
    if (!allFilled(ex, values)) { setNote(t.fill); return; }
    setNote(null);
    start(async () => {
      try {
        const r = await submitExerciseAction({ chapter: run.chapter, token: ex.token, answer: answerOf(ex, values), hintsUsed: hints, durationMs: Math.min(Date.now() - startedAt.current, 3 * 3600_000) });
        if (!r.ok) { setNote(r.error); if (r.reload || r.status === 402) setDead(true); } else if ("unreadable" in r) setNote(`${r.unreadable} ${t.unreadable}`); else setResult(r.correction);
      } catch { setNote(t.network); }
    });
  };
  const right = result?.verdict.correct;
  return (
    <div ref={panel} className="space-y-4">
      <p className="font-display text-sm font-bold text-laterite-600">{run.done >= run.total ? all.epreuve.question.practice : t.step(run.step, run.total)}</p>
      <Card className="sm:p-6">
        <QuestionText q={ex} />
        <form id="proche" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <QuestionFields q={ex} values={values} onChange={setValues} disabled={pending || !!result || dead} reviewed={reviewedOf(result?.verdict, result?.review)} />
          {note ? <Alert tone="attention">{note}</Alert> : null}
        </form>
        <HintList hints={ex.hints} shown={hints} note={all.player.hintNote} />
      </Card>
      {result ? <div className="space-y-4" aria-live="polite"><CorrectionView cards={ex.layout === "pairs" || ex.layout === "memory"} verdict={result.verdict} solution={result.solution} review={result.review} partLabels={ex.parts ? Object.fromEntries(ex.parts.map((p) => [p.id, p.label])) : undefined} /><RewardsSummary rewards={result.rewards} /></div> : null}
      <ActionBar tone={!result ? "libre" : right ? "juste" : result.verdict.score > 0 ? "presque" : "faux"}>
        {result || dead ? (
          <>{result ? <span className="flex min-w-0 flex-1 items-center gap-2 font-display font-bold"><Mark correct={!!right} score={result.verdict.score} size={30} />{right ? all.correction.right : result.verdict.score > 0 ? all.correction.partialShort : all.correction.wrong}</span> : null}
            <Button type="button" data-suite disabled={loading} aria-busy={loading} onClick={onNext}>{loading ? t.loading : right ? t.next : t.again}</Button></>
        ) : (
          <><Button type="submit" form="proche" data-valider disabled={pending} aria-busy={pending} className="max-sm:flex-1">{pending ? t.checking : t.submit}</Button><HintButton used={hints} total={ex.hints.length} onClick={() => setHints((h) => h + 1)} disabled={pending} /></>
        )}
      </ActionBar>
    </div>
  );
}
