"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText } from "@/components/learning/question-fields";
import { Alert } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { showCorrection } from "@/lib/show-correction";
import type { MatchView } from "@/server/univers/service";
import { SoundSwitch } from "./ambiance";
import { Artisan } from "./art";
import { complete } from "./choix";
import { Fin } from "./fin";
import { Choix } from "./panneaux";
import { usePartie, type Partie } from "./partie";
import { hud } from "./recit";
import { Depart, Attente } from "./attente";
import { Stage } from "./stage";

/** Une partie, de l'attente à la signature : la scène d'émail, et le panneau où l'on décide. */
export function Play({ initial, back }: { initial: MatchView; back: string }) {
  const g = usePartie(initial, back), { t, v } = g, p = t.play, [leaving, setLeaving] = useState(false), dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { document.title = `${initial.modeName} | ${t.name}`; }, [initial.modeName, t.name]);
  useEffect(() => { if (leaving) dialog.current?.showModal(); }, [leaving]);
  const alert = g.notice ? <Alert tone={g.notice.tone}>{g.notice.text}</Alert> : null;

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-4 py-16"><h1 className="text-3xl">{p.cancelled}</h1><Link href={back} className="petale mt-6">{t.end.other}</Link></main>;
  if (g.done) return <main><Fin v={v} /></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pt-6 pb-14"><Attente v={v} busy={g.pending} onStart={g.start} onLeave={g.leave} onEnd={() => setTimeout(() => void g.poll(true), 500)} />{alert ? <div className="mt-4 max-w-xl">{alert}</div> : null}</main>;
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {g.counting ? <Depart v={v} onDone={g.counted} /> : null}
      <header className="flex min-h-14 items-center gap-1 border-b-[3px] border-[var(--fil)] bg-[var(--nuit)] pr-3 text-[var(--porcelaine)] sombre sm:pr-5">
        <button type="button" onClick={() => setLeaving(true)} className="grid size-14 shrink-0 place-items-center" aria-label={p.leave}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="var(--porcelaine)" strokeWidth="2.600" aria-hidden><path d="M20 12H5M11 5 4 12l7 7" /></svg></button>
        <div className="min-w-0 flex-1 py-1.5"><h1 className="truncate text-xl sm:text-2xl">{v.modeName}</h1><p className="text-sm leading-tight text-[var(--lilas)]">{p.round(g.head.round, g.head.rounds)}{hud(g.head, t).map((x) => <span key={x}>, {x}</span>)}</p></div>
        {v.until && !g.busy ? <p className="filigrane shrink-0 text-3xl text-[var(--safran2)] tabular-nums"><span className="sr-only">{p.left}</span><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void g.poll(true), 4300)} /></p> : null}
        <span className="max-sm:hidden"><SoundSwitch /></span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(24rem,1fr)_1.5fr]">
        <Stage ref={g.stage} model={g.model} hold={g.hold} sound={g.a.play} onPick={g.touch} className="h-[min(45dvh,24rem)] min-h-64 w-full shrink-0 overflow-hidden bg-[#eee9fb] border-b-[3px] border-[var(--fil)] lg:border-b-0 lg:border-l-[3px] lg:order-last lg:h-auto lg:min-h-0" />
        <div className="relative min-h-0 flex-1 bg-white lg:overflow-y-auto">
          {g.busy ? <Report lines={g.report} title={p.report} /> : g.asking ? <Asked g={g} alert={alert} /> : (
            <div className="space-y-4 px-4 pt-4 sm:px-6">
              {v.relayed ? <Alert tone="info">{p.relayed}</Alert> : null}
              {v.step === "choose" ? null : <Waiting v={v} g={g} />}
              {v.me !== null || v.step === "watch" ? <Choix v={v} d={v.step === "choose" ? g.draft : {}} set={g.set} can={v.step === "choose"} /> : null}
              {alert}
              {v.access !== "SOLO" && v.me !== null ? <Signals v={v} send={g.signal} busy={g.pending} t={t} /> : null}
              {g.report.length ? <details><summary className="lien cursor-pointer">{p.report}</summary><ul className="space-y-1">{g.report.map((x, i) => <li key={i} className="leading-snug">{x}</li>)}</ul></details> : null}
              {v.until && v.step === "choose" ? <p className="text-sm">{p.hurry}</p> : null}
              {v.step === "choose" ? <div className="sticky bottom-0 z-10 border-t-2 border-[var(--lilas)] bg-white -mx-4 px-4 pt-2 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6"><button type="button" data-valider className="petale w-full !min-h-14 !text-xl" disabled={g.pending || !complete(v, g.draft)} aria-busy={g.pending} onClick={g.confirm}>{p.confirm}</button></div> : <div className="h-6" />}
            </div>
          )}
        </div>
      </div>
      {g.lost ? <p role="status" className="fixed inset-x-0 top-14 z-40 bg-[var(--vermillon)] px-4 py-2 text-center font-bold text-white">{p.lost}</p> : null}
      {leaving ? (
        <dialog ref={dialog} onClose={() => setLeaving(false)} className="plaquette m-auto max-w-sm px-6 py-6 backdrop:bg-[#2a1436]/80">
          <h2 className="text-2xl">{p.leave}</h2><p className="mt-2 leading-snug">{v.access === "SOLO" ? p.leaveSolo : p.leaveSure}</p>
          <div className="mt-5 grid gap-2.5"><button type="button" autoFocus className="petale jade" onClick={() => dialog.current?.close()}>{p.stay}</button>{v.access === "SOLO" ? <Link href={back} className="petale or">{p.pause}</Link> : null}<button type="button" className="petale nacre" disabled={g.pending} onClick={g.leave}>{p.yesLeave}</button><span className="justify-self-center sm:hidden"><SoundSwitch /></span></div>
        </dialog>
      ) : null}
    </main>
  );
}
function Report({ lines, title }: { lines: string[]; title: string }) {
  return <div className="px-4 py-5 sm:px-6" aria-live="polite"><h2 className="text-xl">{title}</h2><ul className="mt-3 space-y-2">{lines.map((x, i) => <li key={`${i}${x}`} className="orf-monte border-l-[5px] border-[var(--fil)] pl-3 text-lg leading-snug" style={{ animationDelay: `${Math.min(i, 9) * 170}ms` }}>{x}</li>)}</ul></div>;
}
function Waiting({ v, g }: { v: MatchView; g: Partie }) {
  const p = g.t.play;
  return <div aria-live="polite"><h2 className="text-xl">{v.step === "watch" ? p.watch : v.step === "out" ? p.out : p.wait}</h2>{v.seats.length > 1 ? <p>{p.ready(v.seats.filter((s) => s.ready).length, v.seats.length)}</p> : null}
    <ul className="mt-2 plaquette flex flex-wrap px-2 pt-2">{v.seats.map((s) => <li key={s.i} className={cn("w-12 text-center text-[0.68rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Artisan look={s.look} /><span className="block truncate px-0.5 py-0.5">{s.me ? p.you : s.short}</span></li>)}</ul></div>;
}
/** La question du cours. Plein écran sur téléphone : rien ne distrait pendant qu'on réfléchit. */
function Asked({ g, alert }: { g: Partie; alert: React.ReactNode }) {
  const { t, question: q, outcome: o } = g, p = t.play, all = useT(), sheet = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), after = useRef<HTMLDivElement>(null);
  useEffect(() => { sheet.current?.scrollTo({ top: 0 }); }, []);
  useEffect(() => { if (o) showCorrection(panel.current, after.current, o.review); }, [o]);
  if (!q) return null;
  const good = !!o && o.verdict.score >= 0.6;
  return (
    <div ref={sheet} className="orf-monte fixed bg-white inset-x-0 top-14 bottom-0 z-30 flex flex-col overflow-y-auto px-4 pt-4 sm:px-6 lg:static lg:z-auto lg:min-h-full lg:overflow-visible">
      <p className="text-sm font-bold text-encre-3">{p.answer}</p>
      <div ref={panel} className="mt-1 scroll-mt-4 pb-4">
        <QuestionText q={q} />
        <form id="deposer" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); g.send(); }}><QuestionFields key={g.stamp} q={q} values={g.values} onChange={g.setValues} disabled={g.pending || !!o} reviewed={reviewedOf(o?.verdict, o?.review)} />{alert}</form>
        <HintList hints={q.hints} shown={g.hints} note={all.games.hintNote} />
      </div>
      {o ? <div ref={after} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={q.layout === "pairs" || q.layout === "memory"} verdict={o.verdict} solution={o.solution} review={o.review} partLabels={q.parts ? Object.fromEntries(q.parts.map((x) => [x.id, x.label])) : undefined} /></div> : null}
      <div className="mt-auto" />
      <ActionBar tone={!o ? "libre" : o.verdict.correct ? "juste" : o.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
        {o ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={o.verdict.correct} score={o.verdict.score} size={32} /><b className="filigrane text-xl">{good ? p.ok : o.verdict.score > 0 ? p.half : p.ko}</b></span><button type="button" data-suite className="petale" onClick={g.next}>{g.behind ? p.seeRound : p.goOn}</button></>
          : <><button type="submit" form="deposer" className="petale max-sm:flex-1" disabled={g.pending} aria-busy={g.pending}>{g.pending ? p.judging : p.send}</button><HintButton used={g.hints} total={q.hints.length} onClick={g.hint} disabled={g.pending} /></>}
      </ActionBar>
    </div>
  );
}
/** Des phrases toutes prêtes, à la place d'une messagerie. */
function Signals({ v, send, busy, t }: { v: MatchView; send: (k: number) => void; busy: boolean; t: Partie["t"] }) {
  const p = t.play, sent = v.signals.filter((s) => s.seat === v.me).length;
  return <div>{v.signals.length ? <ul className="space-y-1" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="orf-monte flex items-center gap-2 text-sm"><Artisan look={v.seats[s.seat]!.look} className="w-8 shrink-0" /><span><b>{s.seat === v.me ? p.you : v.seats[s.seat]!.short}</b> « {p.signal[s.key]} »</span></li>)}</ul> : null}
    <details><summary className="lien cursor-pointer">{p.signals}</summary><div className="flex flex-wrap gap-1.5">{p.signal.map((x, k) => <button key={x} type="button" className="alveole" disabled={busy || sent >= 2 || v.step === "watch"} onClick={() => send(k)}>{x}</button>)}</div></details></div>;
}
