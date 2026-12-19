"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { submitDiagnosticAction } from "@/app/actions/learning";
import type { DiagnosticOutcome, ExerciseView } from "@/server/learning/service";
import { Alert, Card, Stat } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
import { AnswerInput, emptyValue, isFilled, type InputKind, type PartValue } from "./answer-input";
import { CorrectionView } from "./correction";
import { RewardsSummary } from "@/components/game/rewards-summary";
import { useT } from "@/i18n/client";

type Done = Exclude<DiagnosticOutcome, { unreadable: Record<string, string> }>;

function initial(items: ExerciseView[]): Record<string, PartValue>[] {
  return items.map((ex) => (ex.parts ? Object.fromEntries(ex.parts.map((p) => [p.id, emptyValue(p.input)])) : { _: emptyValue(ex.input) }));
}

export function DiagnosticForm({ chapter, items, startedAt }: { chapter: string; items: ExerciseView[]; startedAt: number }) {
  const router = useRouter();
  const tt = useT();
  const t = tt.diagnostic;
  const [values, setValues] = useState(() => initial(items));
  const [unreadable, setUnreadable] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState<number[]>([]);
  const [error, setError] = useState<{ msg: string; reload?: boolean } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [pending, start] = useTransition();

  const filledAt = (i: number) => {
    const ex = items[i]!, v = values[i]!;
    return ex.parts ? ex.parts.every((p) => isFilled(p.input, v[p.id]!)) : isFilled(ex.input, v._!);
  };
  const answered = items.filter((_, i) => filledAt(i)).length;

  const submit = () => {
    const empty = items.map((_, i) => i).filter((i) => !filledAt(i));
    setMissing(empty); setError(null);
    if (empty.length) { document.getElementById(`q-${empty[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    start(async () => {
      const r = await submitDiagnosticAction({
        chapter, startedAt,
        answers: items.map((ex, i) => ({ token: ex.token, answer: ex.parts ? values[i]! : values[i]!._! })),
      });
      if (!r.ok) { setError({ msg: r.error, reload: r.reload }); return; }
      if ("unreadable" in r.outcome) {
        setUnreadable(r.outcome.unreadable);
        const first = Object.keys(r.outcome.unreadable)[0];
        if (first) document.getElementById(`q-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      setUnreadable({}); setDone(r.outcome);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  };

  if (done) {
    return (
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label={t.score} value={`${Math.round(done.score * 100)} %`} tone="soleil" />
          <Stat label={t.start} value={t.startValue(done.startLevel)} tone="ndop" hint={t.levelText[done.startLevel as 1 | 2 | 3]} />
          <Stat label={t.right} value={`${done.items.filter((x) => x.verdict.correct).length} / ${done.items.length}`} tone="kola" />
        </div>
        <RewardsSummary rewards={done.rewards} />
        <Card>
          <h2 className="text-xl font-bold">{t.shows}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-encre-2">{done.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {done.skillScores.map((s) => (
              <li key={s.name} className="rounded-2xl bg-craie px-4 py-2">
                <div className="flex justify-between text-sm"><span className="font-semibold">{s.name}</span><span className="tabular-nums">{Math.round(s.score * 100)} %</span></div>
                <div className="mt-1 h-2 rounded-full bg-craie-2"><div className="h-full rounded-full bg-ndop-500" style={{ width: `${Math.round(s.score * 100)}%` }} /></div>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/eleve/chapitre/${chapter}`} className={buttonClass("primaire")} onClick={() => router.refresh()}>{t.seePath}</Link>
          </div>
        </Card>
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">{t.perQuestion}</h2>
          {done.items.map((it, i) => (
            <div key={i} className="space-y-2">
              <p className="font-semibold"><span className="text-encre-3">{t.question(i + 1)} · </span>{it.statement}</p>
              <CorrectionView verdict={it.verdict} solution={it.solution} compact partLabels={items[i]?.parts ? Object.fromEntries(items[i]!.parts!.map((p) => [p.id, p.label])) : undefined} />
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
      {items.map((ex, i) => {
        const miss = missing.includes(i) && !filledAt(i);
        const unr = unreadable[String(i)];
        return (
          <fieldset key={ex.token} id={`q-${i}`} className="scroll-mt-28 rounded-[var(--radius-card)] border border-trait bg-white p-5 shadow-[var(--shadow-relief)]">
            <legend className="sr-only">{t.question(i + 1)}</legend>
            <p className="font-display text-sm font-bold uppercase tracking-[0.14em] text-laterite-600">{t.questionOf(i + 1, items.length)}</p>
            <p className="mt-2 leading-relaxed">{ex.statement}</p>
            <p className="mt-1 font-semibold">{ex.question}</p>
            <div className="mt-4 space-y-4">
              {ex.parts ? ex.parts.map((p) => (
                <AnswerInput key={p.id} kind={p.input as InputKind} label={p.label} value={values[i]![p.id]!} choices={p.choices} disabled={pending}
                  onChange={(v) => setValues((s) => s.map((x, j) => (j === i ? { ...x, [p.id]: v } : x)))} />
              )) : (
                <AnswerInput kind={ex.input as InputKind} label={tt.player.yourAnswer} value={values[i]!._!} choices={ex.choices} disabled={pending}
                  error={unr} onChange={(v) => setValues((s) => s.map((x, j) => (j === i ? { _: v } : x)))} />
              )}
              {ex.parts && unr ? <p className="text-sm text-piment-700">{unr}</p> : null}
              {miss ? <p className="text-sm font-semibold text-laterite-700">{t.answerThis}</p> : null}
            </div>
          </fieldset>
        );
      })}

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-trait bg-white/95 p-4 shadow-[var(--shadow-relief)] backdrop-blur">
        <p className="text-sm text-encre-2"><span className="font-semibold tabular-nums">{t.filled(answered, items.length)}</span> {t.filledText}</p>
        <Button type="submit" disabled={pending} aria-busy={pending}>{pending ? tt.player.checking : t.finish}</Button>
      </div>
      {Object.keys(unreadable).length ? <Alert tone="attention" title={t.unreadableTitle}>{t.unreadableText}</Alert> : null}
      {error ? <Alert tone="erreur">{error.msg} {error.reload ? <button type="button" className="font-semibold underline" onClick={() => location.reload()}>{tt.player.reload}</button> : null}</Alert> : null}
    </form>
  );
}
