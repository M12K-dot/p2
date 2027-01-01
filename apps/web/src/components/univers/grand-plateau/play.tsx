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
import { Joueur } from "./art";
import { Fin } from "./fin";
import { Panneau, Scores } from "./panneau";
import { usePartie, type Partie } from "./partie";
import { couleur, hud } from "./recit";
import { Depart, Salle } from "./salle";
import { Stage } from "./stage";

/** Une partie, de la salle d'attente au bilan : le plateau d'un côté, le coup qu'on prépare de l'autre. */
export function Play({ initial, back }: { initial: MatchView; back: string }) {
  const g = usePartie(initial, back), { p, v } = g, t = p.play, [leaving, setLeaving] = useState(false), dialog = useRef<HTMLDialogElement>(null), mode = p.modes[v.mode];
  useEffect(() => { document.title = `${initial.modeName} | ${p.name}`; }, [initial.modeName, p.name]);
  useEffect(() => { if (leaving) dialog.current?.showModal(); }, [leaving]);
  const alert = g.notice ? <Alert tone={g.notice.tone}>{g.notice.text}</Alert> : null;

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-4 py-16"><h1 className="text-3xl">{t.cancelled}</h1><Link href={back} className="galet mt-6">{p.end.other}</Link></main>;
  if (g.done) return <main><Fin v={v} /></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pt-6 pb-14"><Salle v={v} busy={g.pending} onStart={g.start} onSwitch={g.swap} onLeave={g.leave} onEnd={() => setTimeout(() => void g.poll(true), 500)} />{alert ? <div className="mt-4 max-w-xl">{alert}</div> : null}</main>;
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {g.counting ? <Depart v={v} onDone={g.counted} /> : null}
      <header className="relative z-10 flex min-h-14 items-center gap-1 bg-[linear-gradient(168deg,#4a2e20,#33201a)] pr-3 text-[var(--lait)] shadow-[0_0.25rem_0_#21140f] sm:pr-5">
        <button type="button" onClick={() => setLeaving(true)} className="grid size-14 shrink-0 place-items-center" aria-label={t.leave}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H6M11.500 6 5.500 12l6 6" /></svg></button>
        <div className="min-w-0 flex-1 py-1.5"><h1 className="truncate text-lg sm:text-xl">{v.modeName}</h1><p className="text-sm leading-tight text-[var(--pale)]">{t.round(g.head.round, g.head.rounds)}{hud(g.head, p).map((x) => <span key={x}>, {x}</span>)}</p></div>
        {v.until && !g.busy ? <p className="taille shrink-0 text-3xl text-[var(--or)] tabular-nums"><span className="sr-only">{t.left}</span><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void g.poll(true), 4300)} /></p> : null}
        <span className="max-sm:hidden"><SoundSwitch /></span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(23rem,1fr)_1.7fr]">
        <Stage ref={g.stage} model={g.model} hold={g.hold} sound={g.a.play} onPick={g.touch} className="h-[min(52dvh,27rem)] min-h-72 w-full shrink-0 overflow-hidden bg-[#c9a36a] lg:order-last lg:h-auto lg:min-h-0" />
        <div className="relative min-h-0 flex-1 lg:overflow-y-auto">
          {g.busy ? <Recit lines={g.report} title={t.report} /> : g.asking ? <Question g={g} alert={alert} /> : (
            <div className="space-y-4 px-4 pt-4 sm:px-6">
              {v.relayed ? <Alert tone="info">{t.relayed}</Alert> : null}
              <Scores v={v} />
              {v.step === "choose" ? null : <Attente v={v} g={g} />}
              <Panneau v={v} d={g.draft} set={g.set} can={v.step === "choose"} />
              {alert}
              {v.access !== "SOLO" && v.me !== null ? <Signaux v={v} send={g.signal} busy={g.pending} p={p} /> : null}
              {g.report.length ? <details><summary className="lien cursor-pointer">{t.report}</summary><ul className="space-y-1">{g.report.map((x, i) => <li key={i} className="leading-snug">{x}</li>)}</ul></details> : null}
              {mode ? <details><summary className="lien cursor-pointer">{t.rule}</summary><ol className="list-decimal space-y-1 pl-5 leading-snug">{mode.steps.map((x) => <li key={x}>{x}</li>)}</ol><p className="mt-2 leading-snug">{p.prep.miss}</p></details> : null}
              {v.until && v.step === "choose" ? <p className="text-sm">{t.hurry}</p> : null}
              {v.step === "choose" ? <div className="sticky bottom-0 z-10 -mx-4 bg-gradient-to-t from-[#e6cc99] from-70% to-transparent px-4 pt-5 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6"><button type="button" data-valider className="galet w-full !min-h-14 !text-xl" disabled={g.pending || !g.ready} aria-busy={g.pending} onClick={g.confirm}>{t.confirm}</button></div> : <div className="h-6" />}
            </div>
          )}
        </div>
      </div>
      {g.lost ? <p role="status" className="fixed inset-x-0 top-14 z-40 bg-[var(--braise)] px-4 py-2 text-center font-bold text-white">{t.lost}</p> : null}
      {leaving ? (
        <dialog ref={dialog} onClose={() => setLeaving(false)} className="dalle m-auto max-w-sm px-6 py-6 text-[var(--encre)] backdrop:bg-[#2b1d17]/75">
          <h2 className="text-2xl">{t.leave}</h2><p className="mt-2 leading-snug">{v.access === "SOLO" ? t.leaveSolo : t.leaveSure}</p>
          <div className="mt-5 grid gap-3"><button type="button" autoFocus className="galet" onClick={() => dialog.current?.close()}>{t.stay}</button>{v.access === "SOLO" ? <Link href={back} className="galet sombre">{t.pause}</Link> : null}<button type="button" className="galet feu" disabled={g.pending} onClick={g.leave}>{t.yesLeave}</button><span className="justify-self-center sm:hidden"><SoundSwitch /></span></div>
        </dialog>
      ) : null}
    </main>
  );
}
function Recit({ lines, title }: { lines: string[]; title: string }) {
  return <div className="px-4 py-5 sm:px-6" aria-live="polite"><h2 className="text-xl">{title}</h2><ul className="mt-3 space-y-2.5">{lines.map((x, i) => <li key={`${i}${x}`} className="dalle tombe px-4 py-2.5 leading-snug" style={{ animationDelay: `${Math.min(i, 9) * 190}ms` }}>{x}</li>)}</ul></div>;
}
function Attente({ v, g }: { v: MatchView; g: Partie }) {
  const t = g.p.play, sand = v.step === "out" && v.mode === "la-conquete-chronometree";
  return <div aria-live="polite"><h2 className="text-xl">{v.step === "watch" ? t.watch : sand ? t.outSand : v.step === "out" ? t.out : t.wait}</h2>{v.seats.length > 1 ? <p>{t.ready(v.seats.filter((s) => s.ready).length, v.seats.length)}</p> : null}
    <ul className="mt-2 flex flex-wrap gap-1">{v.seats.slice(0, 40).map((s) => <li key={s.i} className={cn("w-12 text-center text-[0.7rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Joueur look={s.look} col={couleur(v, s.i)} /><span className="block truncate">{s.me ? t.you : s.short}</span></li>)}</ul></div>;
}
/** La question du cours. Plein écran sur téléphone : rien ne distrait pendant qu'on réfléchit. */
function Question({ g, alert }: { g: Partie; alert: React.ReactNode }) {
  const { p, question: q, outcome: o } = g, t = p.play, all = useT(), sheet = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), after = useRef<HTMLDivElement>(null);
  useEffect(() => { sheet.current?.scrollTo({ top: 0 }); }, []);
  useEffect(() => { if (o) showCorrection(panel.current, after.current, o.review); }, [o]);
  if (!q) return null;
  const good = !!o && o.verdict.score >= 0.6;
  return (
    <div ref={sheet} className="tombe fixed inset-x-0 top-14 bottom-0 z-30 flex flex-col overflow-y-auto bg-[var(--lait)] px-4 pt-4 sm:px-6 lg:static lg:z-auto lg:min-h-full lg:overflow-visible">
      <p className="text-sm font-bold text-encre-3">{t.answer}</p>
      <div ref={panel} className="mt-1 scroll-mt-4 pb-4">
        <QuestionText q={q} />
        <form id="deposer" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); g.send(); }}><QuestionFields key={g.stamp} q={q} values={g.values} onChange={g.setValues} disabled={g.pending || !!o} reviewed={reviewedOf(o?.verdict, o?.review)} />{alert}</form>
        <HintList hints={q.hints} shown={g.hints} note={all.games.hintNote} />
      </div>
      {o ? <div ref={after} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={q.layout === "pairs" || q.layout === "memory"} verdict={o.verdict} solution={o.solution} review={o.review} partLabels={q.parts ? Object.fromEntries(q.parts.map((x) => [x.id, x.label])) : undefined} /></div> : null}
      <div className="mt-auto" />
      <ActionBar tone={!o ? "libre" : o.verdict.correct ? "juste" : o.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
        {o ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={o.verdict.correct} score={o.verdict.score} size={32} /><b className="taille text-xl">{good ? t.ok : o.verdict.score > 0 ? t.half : t.ko}</b></span><button type="button" data-suite className="galet" onClick={g.next}>{g.behind ? t.seeRound : t.goOn}</button></>
          : <><button type="submit" form="deposer" className="galet max-sm:flex-1" disabled={g.pending} aria-busy={g.pending}>{g.pending ? t.judging : t.send}</button><HintButton used={g.hints} total={q.hints.length} onClick={g.hint} disabled={g.pending} /></>}
      </ActionBar>
    </div>
  );
}
/** Des phrases toutes prêtes, à la place d'une messagerie. */
function Signaux({ v, send, busy, p }: { v: MatchView; send: (k: number) => void; busy: boolean; p: Partie["p"] }) {
  const t = p.play, sent = v.signals.filter((s) => s.seat === v.me).length;
  return <div>{v.signals.length ? <ul className="space-y-1" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="tombe flex items-center gap-2 text-sm"><Joueur look={v.seats[s.seat]!.look} col={couleur(v, s.seat)} className="w-8 shrink-0" /><span><b>{s.seat === v.me ? t.you : v.seats[s.seat]!.short}</b>{p.colon}{t.signal[s.key]}</span></li>)}</ul> : null}
    <details><summary className="lien cursor-pointer">{t.signals}</summary><div className="flex flex-wrap gap-2">{t.signal.map((x, k) => <button key={x} type="button" className="creux" disabled={busy || sent >= 2 || v.step === "watch"} onClick={() => send(k)}>{x}</button>)}</div></details></div>;
}
