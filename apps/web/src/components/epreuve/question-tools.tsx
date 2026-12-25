"use client";
import { useState } from "react";
import { chooseSkillAction, editQuestionAction, removeQuestionAction, reportAnswerAction } from "@/app/actions/epreuve";
import { Alert } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { useWork } from "./paper-tools";

type Choice = { id: string; name: string };
/** Dire de quelle leçon il s'agit : les propositions de P2 d'abord, toute la liste ensuite. */
export function SkillPicker({ paperId, questionId, current, candidates, all, open: first }: { paperId: string; questionId: string; current: string | null; candidates: Choice[]; all: Choice[]; open: boolean }) {
  const t = useT().epreuve.question, { pending, error, work } = useWork(), [open, setOpen] = useState(first);
  const choose = (id: string) => work(() => chooseSkillAction(paperId, questionId, id), () => setOpen(false));
  if (!open) return <button type="button" data-autre-lecon onClick={() => setOpen(true)} className="min-h-11 font-semibold text-ndop-700 underline decoration-2 underline-offset-4">{t.change}</button>;
  return (
    <div className="space-y-3">
      {candidates.length ? <div className="flex flex-wrap gap-2">{candidates.map((c) => <button key={c.id} type="button" disabled={pending} aria-pressed={c.id === current} onClick={() => choose(c.id)} className={cn("min-h-11 rounded-xl border-2 px-3.5 py-1.5 text-left leading-tight font-semibold disabled:opacity-60", c.id === current ? "border-ndop-700 bg-ndop-700 text-white" : "border-encre-3/80 bg-white hover:border-ndop-700")}>{c.name}</button>)}</div> : null}
      <Select aria-label={t.others} disabled={pending} value="" onChange={(e) => { if (e.target.value) choose(e.target.value); }} className="max-w-md"><option value="">{t.pick}…</option>{all.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
      {error ? <Alert tone="attention">{error}</Alert> : null}
    </div>
  );
}

const area = "w-full rounded-xl border-2 border-encre-3/80 bg-white p-3 text-base leading-relaxed focus:border-ndop-500 focus:outline-none";
export function QuestionEditor({ paperId, questionId, body, statement }: { paperId: string; questionId: string; body: string; statement: string }) {
  const t = useT().epreuve.question, { pending, error, work } = useWork(), [open, setOpen] = useState(false), [b, setB] = useState(body), [s, setS] = useState(statement);
  if (!open) return <Button type="button" variant="discret" data-corriger onClick={() => { setB(body); setS(statement); setOpen(true); }}>{t.edit}</Button>;
  return (
    <form className="w-full space-y-3 rounded-xl border-2 border-ndop-200 bg-ndop-50 p-4" onSubmit={(e) => { e.preventDefault(); work(() => editQuestionAction(paperId, questionId, b, s), () => setOpen(false)); }}>
      <p className="text-encre-2">{t.editText}</p>
      <label className="block space-y-1"><span className="text-sm font-semibold">{t.editBody}</span><textarea data-corriger-texte className={area} rows={4} maxLength={4000} value={b} onChange={(e) => setB(e.target.value)} /></label>
      <label className="block space-y-1"><span className="text-sm font-semibold">{t.editStatement}</span><textarea className={area} rows={5} maxLength={12000} value={s} onChange={(e) => setS(e.target.value)} /></label>
      <div className="flex flex-wrap gap-2"><Button disabled={pending || !b.trim()} aria-busy={pending}>{t.save}</Button><Button type="button" variant="contour" disabled={pending} onClick={() => setOpen(false)}>{t.cancel}</Button><Button type="button" variant="discret" disabled={pending} onClick={() => work(() => removeQuestionAction(questionId))}>{t.remove}</Button></div>
      {error ? <Alert tone="attention">{error}</Alert> : null}
    </form>
  );
}

export function ReportAnswer({ questionId, done }: { questionId: string; done: boolean }) {
  const t = useT().epreuve.question, { pending, error, work } = useWork(), [open, setOpen] = useState(false), [sent, setSent] = useState(done), [text, setText] = useState("");
  if (sent) return <p role="status" className="text-sm font-semibold text-encre-2">{t.reported}</p>;
  if (!open) return <button type="button" data-signaler onClick={() => setOpen(true)} className="min-h-11 text-sm font-semibold text-encre-2 underline underline-offset-4">{t.report}</button>;
  return (
    <form className="space-y-3 rounded-xl border border-trait p-4" onSubmit={(e) => { e.preventDefault(); work(() => reportAnswerAction(questionId, text), () => setSent(true)); }}>
      <p className="text-sm text-encre-2">{t.reportText}</p>
      <textarea aria-label={t.reportPlaceholder} placeholder={t.reportPlaceholder} className={area} rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex gap-2"><Button size="md" disabled={pending}>{t.reportSend}</Button><Button type="button" variant="discret" onClick={() => setOpen(false)}>{t.cancel}</Button></div>
      {error ? <Alert tone="attention">{error}</Alert> : null}
    </form>
  );
}
