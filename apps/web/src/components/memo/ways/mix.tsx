"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { startMixAction } from "@/app/actions/memo";
import { submitExerciseAction } from "@/app/actions/learning";
import { RewardsSummary } from "@/components/game/rewards-summary";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues, type Values } from "@/components/learning/question-fields";
import { Button } from "@/components/ui/button";
import { Alert, Badge, Card } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { markDone, mixPick } from "@/lib/memo-ways";
import { drawn, showCorrection } from "@/lib/show-correction";
import type { MixItem } from "@/server/memo/ways";
import type { Correction } from "@/server/learning/service";
import { WayEnd, type WayProps } from "./parts";

type Score = { name: string; spotted: boolean; ok: boolean };

/** Mélanger les exercices : on reconnaît la leçon, puis on résout. Les réponses sont corrigées par le serveur. */
export function MixWay({ userId, lessons, wanted, lang }: WayProps) {
  const t = useT().memo.ways.melanger;
  const [picked, setPicked] = useState(() => {
    const first = lessons.find((l) => l.id === wanted), rest = mixPick(lessons.filter((l) => l !== first), 3).map((l) => l.id);
    return first ? [first.id, ...rest].slice(0, 3) : rest;
  });
  const [items, setItems] = useState<MixItem[] | null>(null), [scores, setScores] = useState<Score[]>([]);
  const [error, setError] = useState<string | null>(null), [pending, start] = useTransition();
  const need = Math.min(3, lessons.length);

  const go = () => { setError(null); start(async () => {
    try {
      const r = await startMixAction(picked);
      if (!r.ok) setError(r.error); else { setScores([]); setItems(r.items); }
    } catch { setError(t.network); }
  }); };
  const next = (s: Score) => { const all = [...scores, s]; setScores(all); if (all.length === items!.length) markDone(userId, "melanger"); };
  // un exercice que le serveur n'a pas pu corriger ne compte pas : offre du jour épuisée, on s'arrête là ; sinon on le retire
  const skip = (why: string, stop: boolean) => {
    const kept = items!.filter((_, i) => (stop ? i < scores.length : i !== scores.length));
    setError(kept.length ? null : why); setItems(kept.length ? kept : null);
    if (kept.length && kept.length === scores.length) markDone(userId, "melanger");
  };

  if (lessons.length < 2) return <Card><p className="text-encre-2">{t.needTwo}</p></Card>;
  if (items?.length && scores.length < items.length) return <Exercise key={items[scores.length]!.exercise.token} item={items[scores.length]!} names={[...new Map(items.map((x) => [x.lesson, x.name])).entries()]} index={scores.length} total={items.length} lang={lang} onNext={next} onSkip={skip} />;
  if (items?.length) return (
    <WayEnd title={t.result(scores.filter((s) => s.ok).length, scores.length)} onAgain={() => setItems(null)} againLabel={t.newMix}>
      <p className="font-semibold">{t.spotted(scores.filter((s) => s.spotted).length, scores.length)}</p>
      <div>
        <h3 className="mb-2 font-bold">{t.byLesson}</h3>
        <ul className="space-y-2" lang={lang}>{[...new Set(scores.map((s) => s.name))].map((n) => { const mine = scores.filter((s) => s.name === n); return <li key={n} className="flex items-center justify-between gap-3 rounded-xl bg-craie-2 px-3 py-2"><span className="min-w-0">{n}</span><b className="shrink-0 tabular-nums">{mine.filter((s) => s.ok).length} / {mine.length}</b></li>; })}</ul>
      </div>
      <p className="text-encre-2">{t.tip}</p>
    </WayEnd>
  );
  const chapters = [...new Set(lessons.map((l) => l.slug))];
  return (
    <Card className="space-y-4 sm:p-6">
      <div><h2 className="text-xl font-bold">{t.pick}</h2><p className="mt-1 text-encre-2">{t.pickText}</p></div>
      <div className="max-h-96 space-y-4 overflow-y-auto pr-1" lang={lang}>
        {chapters.map((c) => (
          <fieldset key={c}>
            <legend className="mb-2 text-sm font-semibold text-encre-3">{lessons.find((l) => l.slug === c)!.chapter}</legend>
            <div className="flex flex-wrap gap-2">
              {lessons.filter((l) => l.slug === c).map((l) => { const on = picked.includes(l.id); return (
                <button key={l.id} type="button" data-melange aria-pressed={on} disabled={!on && picked.length >= 3} onClick={() => setPicked(on ? picked.filter((x) => x !== l.id) : [...picked, l.id])}
                  className={cn("min-h-11 rounded-2xl border-2 px-3.5 py-1.5 text-left leading-tight font-semibold disabled:opacity-45", on ? "border-ndop-700 bg-ndop-700 text-white" : "border-encre-3/80 bg-white enabled:hover:border-ndop-700")}>{l.name}</button>
              ); })}
            </div>
          </fieldset>
        ))}
      </div>
      {error ? <Alert tone="attention">{error}</Alert> : null}
      <div className="flex flex-wrap items-center gap-3"><Button type="button" size="lg" data-melanger disabled={pending || picked.length < need} aria-busy={pending} onClick={go}>{pending ? t.loading : t.start}</Button>{picked.length < need ? <p className="text-sm text-encre-3">{t.need}</p> : null}</div>
      <p className="text-sm text-encre-3">{t.quota}</p>
    </Card>
  );
}

function Exercise({ item, names, index, total, lang, onNext, onSkip }: { item: MixItem; names: [string, string][]; index: number; total: number; lang: "fr" | "en"; onNext: (s: Score) => void; onSkip: (why: string, stop: boolean) => void }) {
  const all = useT(), t = all.memo.ways.melanger, ex = item.exercise;
  const [guess, setGuess] = useState<string | null>(null), [values, setValues] = useState<Values>(() => initialValues(ex)), [hints, setHints] = useState(0);
  const [result, setResult] = useState<Correction | null>(null), [note, setNote] = useState<{ tone: "attention" | "erreur"; text: string } | null>(null), [dead, setDead] = useState<"quota" | "stale" | null>(null);
  const [pending, start] = useTransition(), startedAt = useRef(Date.now());
  const last = index === total - 1, spotted = guess === item.lesson, panel = useRef<HTMLDivElement>(null);
  useEffect(() => { if (result && drawn(result.review)) showCorrection(panel.current, null, result.review); }, [result]);
  const submit = () => {
    if (!allFilled(ex, values)) { setNote({ tone: "attention", text: t.fill }); return; }
    setNote(null);
    start(async () => {
      let r: Awaited<ReturnType<typeof submitExerciseAction>>;
      try { r = await submitExerciseAction({ chapter: item.slug, token: ex.token, answer: answerOf(ex, values), hintsUsed: hints, durationMs: Math.min(Date.now() - startedAt.current, 3 * 3600_000) }); }
      catch { setNote({ tone: "attention", text: t.network }); return; }
      if (!r.ok) {
        setNote({ tone: "attention", text: r.error });
        // offre du jour épuisée ou exercice périmé : inutile de renvoyer la même réponse
        if (r.status === 402) setDead("quota"); else if (r.reload) setDead("stale");
        return;
      }
      if ("unreadable" in r) setNote({ tone: "attention", text: `${r.unreadable} ${t.unreadable}` }); else setResult(r.correction);
    });
  };
  const partLabels = ex.parts ? Object.fromEntries(ex.parts.map((p) => [p.id, p.label])) : undefined;
  return (
    <div ref={panel} className="space-y-4">
      <div className="flex items-center justify-between gap-3"><Badge tone="soleil">{t.count(index + 1, total)}</Badge>
        <span aria-hidden className="flex gap-1.5">{Array.from({ length: total }, (_, i) => <span key={i} className={cn("size-2.5 rotate-45 rounded-[2px]", i < index ? "bg-kola-500" : i === index ? "bg-soleil-500" : "bg-trait")} />)}</span></div>
      <Card className="sm:p-6">
        <QuestionText q={ex} />
        {guess === null ? (
          <div className="mt-5 space-y-3 rounded-2xl bg-ndop-50 p-4">
            <p className="font-semibold">{t.which}</p>
            <div className="grid gap-2" lang={lang}>{names.map(([id, name]) => <button key={id} type="button" data-devine onClick={() => setGuess(id)} className="min-h-12 rounded-2xl border-2 border-ndop-200 bg-white px-4 py-2 text-left font-semibold hover:border-ndop-500">{name}</button>)}</div>
          </div>
        ) : (
          <>
            <p role="status" className={cn("mt-4 rounded-2xl px-4 py-2.5 font-semibold", spotted ? "bg-kola-50 text-kola-700" : "bg-laterite-50 text-laterite-700")}>{spotted ? t.yes : t.no(item.name)} {result ? null : t.solve}</p>
            <form id="melange" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
              <QuestionFields q={ex} values={values} onChange={setValues} disabled={pending || !!result || !!dead} reviewed={reviewedOf(result?.verdict, result?.review)} />
              {note ? <Alert tone={note.tone}>{note.text}</Alert> : null}
            </form>
            <HintList hints={ex.hints} shown={hints} note={all.player.hintNote} />
          </>
        )}
      </Card>
      {result ? <div className="space-y-4" aria-live="polite"><CorrectionView cards={ex.layout === "pairs" || ex.layout === "memory"} verdict={result.verdict} solution={result.solution} review={result.review} partLabels={partLabels} /><RewardsSummary rewards={result.rewards} /></div> : null}
      {guess === null ? null : (
        <ActionBar tone={!result ? "libre" : result.verdict.correct ? "juste" : result.verdict.score > 0 ? "presque" : "faux"}>
          {result || dead ? (
            <>{result ? <span className="flex min-w-0 flex-1 items-center gap-2 font-display font-bold"><Mark correct={result.verdict.correct} score={result.verdict.score} size={30} />{result.verdict.correct ? all.correction.right : result.verdict.score > 0 ? all.correction.partialShort : all.correction.wrong}</span> : null}
              <Button type="button" data-suite onClick={() => (dead ? onSkip(note?.text ?? "", dead === "quota") : onNext({ name: item.name, spotted, ok: !!result?.verdict.correct }))}>{last || dead === "quota" ? t.see : t.nextEx}</Button></>
          ) : (
            <><Button type="submit" form="melange" disabled={pending} aria-busy={pending} className="max-sm:flex-1">{pending ? t.checking : t.submit}</Button><HintButton used={hints} total={ex.hints.length} onClick={() => setHints((h) => h + 1)} disabled={pending} /></>
          )}
        </ActionBar>
      )}
    </div>
  );
}
