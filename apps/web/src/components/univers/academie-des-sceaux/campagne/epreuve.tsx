"use client";
import { useEffect, useRef, useState } from "react";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText } from "@/components/learning/question-fields";
import { useT } from "@/i18n/client";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import { showCorrection } from "@/lib/show-correction";
import type { Campagne } from "./fil";
import { personne } from "./modele";

/** Une épreuve : des questions qui se suivent, chacune corrigée avant la suivante. */
export function Epreuve({ x }: { x: Campagne }) {
  const t = useA(), p = t.play, c = t.loi.campagne, all = useT(), e = x.essai!, o = x.outcome, q = e.question, [sur, setSur] = useState(false), panel = useRef<HTMLDivElement>(null), after = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { if (o) showCorrection(panel.current, after.current, o.review); }, [o]);
  useEffect(() => { sheet.current?.scrollTo({ top: 0 }); setSur(false); }, [e.id, e.rang]);
  const survie = e.sorte === "survie", contre = personne(x.v, e.cfg.contre ?? null), good = !!o && o.verdict.score >= 0.6, peut = survie && x.justes.length > 0;
  return (
    <div ref={sheet} className="page leve fixed inset-x-0 top-[3.75rem] bottom-0 z-30 flex flex-col overflow-y-auto rounded-t-[1.75rem] px-4 pt-4 sm:px-7 lg:static lg:z-auto lg:min-h-full lg:overflow-visible lg:rounded-[1.75rem] lg:pt-5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1"><p className="ample text-lg !font-semibold">{c.epreuves[e.sorte]![0]}{contre ? <span className="font-normal text-encre-2"> {c.essai.contre(contre.nom)}</span> : null}</p><p className="text-sm text-encre-3">{survie ? c.essai.serie(e.rang + 1) : c.essai.rang(e.rang + 1, e.total)}</p></div>
        <ol aria-hidden className="flex max-w-[45%] flex-wrap justify-end gap-1.5">{Array.from({ length: survie ? Math.max(x.justes.length + (o ? 0 : 1), 3) : e.total }, (_, i) => <li key={i} className={cn("size-3.5 rounded-full", x.justes[i] === undefined ? (i === x.justes.length && !o ? "shadow-[inset_0_0_0_2px_var(--lagune)]" : "bg-craie-2") : x.justes[i] ? "bg-[var(--lagune)]" : "bg-[#c9502f]")} />)}</ol>
      </div>
      <div ref={panel} className="mt-3 scroll-mt-4 pb-4">
        <QuestionText q={q} />
        <form id="epreuve" className="mt-4 space-y-5" noValidate onSubmit={(ev) => { ev.preventDefault(); if (!o) x.submit(); }}>
          <QuestionFields key={`${e.id}/${e.rang}`} q={q} values={x.values} onChange={x.setValues} disabled={x.pending || o !== null} reviewed={reviewedOf(o?.verdict, o?.review)} />
          {x.notice ? <p role="alert" className="rounded-2xl bg-[#fbd9cb] px-4 py-3 font-semibold text-[#6d2410]">{x.notice}</p> : null}
        </form>
        <HintList hints={q.hints} shown={x.hints} note={all.games.hintNote} />
      </div>
      {o ? <div ref={after} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={q.layout === "pairs" || q.layout === "memory"} verdict={o.verdict} solution={o.solution} review={o.review} partLabels={q.parts ? Object.fromEntries(q.parts.map((y) => [y.id, y.label])) : undefined} /></div> : null}
      {!o || (o.suite && survie) ? <div className="mb-3">{sur ? <div className="rounded-3xl bg-craie-2 px-4 py-4"><p className="leading-snug">{c.essai.laisserSur}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" className="galet petit" onClick={() => setSur(false)}>{c.essai.garder}</button><button type="button" className="galet creux petit" disabled={x.pending} onClick={x.arreter}>{c.essai.oui}</button></div></div> : peut ? <button type="button" className="lien" disabled={x.pending} onClick={x.arreter}>{c.essai.encaisser}</button> : o ? null : <button type="button" className="lien text-sm" onClick={() => setSur(true)}>{c.essai.laisser}</button>}</div> : null}
      <div className="mt-auto" /><ActionBar tone={!o ? "libre" : o.verdict.correct ? "juste" : o.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
        {o ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={o.verdict.correct} score={o.verdict.score} size={32} /><b className="ample text-xl !font-semibold">{good ? p.ok : o.verdict.score > 0 ? p.half : p.ko}</b></span><button type="button" data-suite className="galet" onClick={x.suite}>{o.suite ? c.essai.suivante : c.essai.fin}</button></>
          : <><button type="submit" form="epreuve" className="galet max-sm:flex-1" disabled={x.pending} aria-busy={x.pending}>{x.pending ? p.judging : p.send}</button><HintButton used={x.hints} total={q.hints.length} onClick={x.hint} disabled={x.pending} /></>}
      </ActionBar>
    </div>
  );
}
