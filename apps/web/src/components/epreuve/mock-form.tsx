"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { finishMockAction } from "@/app/actions/epreuve";
import { ActionBar } from "@/components/learning/action-bar";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues, type Values } from "@/components/learning/question-fields";
import { Alert, Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import type { ExerciseView } from "@/server/learning/service";

/** La copie d'une épreuve blanche : tout se remplit, puis se rend en une fois. */
export function MockForm({ paperId, mockId, items, startedAt, minutes }: { paperId: string; mockId: string; items: { exercise: ExerciseView; points: number }[]; startedAt: number; minutes: number }) {
  const all = useT().epreuve, t = all.mock, router = useRouter(), key = `p2.blanche.${mockId}`, blank = useMemo(() => items.map((x) => initialValues(x.exercise)), [items]);
  const [values, setValues] = useState<Values[]>(blank), [bad, setBad] = useState<Record<string, string>>({}), [error, setError] = useState<string | null>(null), [ask, setAsk] = useState(false), [now, setNow] = useState(startedAt), [loaded, setLoaded] = useState(false), [pending, start] = useTransition();
  useEffect(() => {
    try {
      const d: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (Array.isArray(d) && d.length === blank.length) setValues(blank.map((b, i) => (d[i] && typeof d[i] === "object" && Object.keys(b).every((k) => k in (d[i] as object) && typeof (d[i] as Values)[k] === typeof b[k]) ? (d[i] as Values) : b)));
    } catch { /* brouillon illisible : on repart d'une copie blanche */ }
    setLoaded(true); setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(id);
  }, [key, blank]);
  useEffect(() => { if (loaded) try { localStorage.setItem(key, JSON.stringify(values)); } catch { /* mémoire bloquée */ } }, [values, loaded, key]);
  const filled = items.map((x, i) => allFilled(x.exercise, values[i]!)), done = filled.filter(Boolean).length, left = Math.ceil(minutes - (now - startedAt) / 60_000);
  const go = (i: number | string) => document.getElementById(`q-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  const give = () => { setAsk(false); setError(null); setBad({}); start(async () => {
    try {
      const r = await finishMockAction(paperId, mockId, Object.fromEntries(items.flatMap((x, i) => (filled[i] ? [[String(i), answerOf(x.exercise, values[i]!)]] : []))), Math.min(Date.now() - startedAt, 24 * 3600_000));
      if (!r.ok) { setError(r.error); return; }
      if ("unreadable" in r.result) { setBad(r.result.unreadable); go(Object.keys(r.result.unreadable)[0]!); return; }
      try { localStorage.removeItem(key); } catch { /* mémoire bloquée */ }
      router.refresh(); window.scrollTo({ top: 0 });
    } catch { setError(all.errors.network); }
  }); };
  return (
    <form className="space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); if (done < items.length) setAsk(true); else give(); }}>
      {items.map((x, i) => (
        <Card key={i} id={`q-${i}`} className="scroll-mt-28 sm:p-6">
          <p className="mb-2 flex justify-between font-display text-sm font-bold text-laterite-600"><span>{t.question(i + 1)}</span><span className="tabular-nums">{all.paper.points(String(x.points).replace(".", ","))}</span></p>
          <QuestionText q={x.exercise} />
          <div className="mt-4 space-y-4"><QuestionFields q={x.exercise} values={values[i]!} disabled={pending} onChange={(v) => setValues((s) => s.map((y, j) => (j === i ? v : y)))} />{bad[String(i)] ? <p role="alert" className="font-semibold text-piment-700">{bad[String(i)]}</p> : null}</div>
        </Card>
      ))}
      {Object.keys(bad).length ? <Alert tone="attention">{t.unreadable}</Alert> : null}
      {error ? <Alert tone="attention">{error}</Alert> : null}
      <ActionBar>
        {ask ? <><p className="min-w-0 flex-1 font-semibold" role="alert">{t.giveBlank(items.length - done)}</p><Button type="button" data-rendre-oui disabled={pending} onClick={give}>{t.giveYes}</Button><Button type="button" variant="contour" onClick={() => { setAsk(false); go(filled.indexOf(false)); }}>{t.stay}</Button></>
          : <><p className="min-w-0 flex-1 text-sm leading-snug"><b className="tabular-nums">{t.filled(done, items.length)}</b><br /><span className="text-encre-2" suppressHydrationWarning>{t.left(left)}</span></p><Button data-rendre disabled={pending} aria-busy={pending}>{pending ? t.grading : t.give}</Button></>}
      </ActionBar>
    </form>
  );
}
