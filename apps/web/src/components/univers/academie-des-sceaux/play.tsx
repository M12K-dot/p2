"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SceauxMode } from "@p2/game/src/academie-des-sceaux/types";
import { chooseAction, signalAction, startMatchAction, switchTeamAction } from "@/app/actions/univers";
import { Countdown } from "@/components/arena/countdown";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText } from "@/components/learning/question-fields";
import { useT } from "@/i18n/client";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import { showCorrection } from "@/lib/show-correction";
import type { MatchView } from "@/server/univers/service";
import { Son, useAmbiance } from "./ambiance";
import { Eleve } from "./art";
import { Choices, complete, merge } from "./choices";
import { Finish } from "./finish";
import { Appel, Lobby } from "./lobby";
import { hud } from "./narration";
import { usePartie, type Notice } from "./partie";
import { Stage } from "./stage";
import { IMAGES, garde, lisImage, saitVolume, type ImageVoulue } from "../volume/image";
import { EcranAcademie } from "./volume/ecran";
import { MODES } from "./volume/modes";

const Mot = ({ n }: { n: Notice }) => (n ? <p role="alert" className="rounded-2xl bg-[#fbd9cb] px-4 py-3 font-semibold text-[#6d2410]">{n.text}</p> : null);

/** Une partie, de la concession à la fin. Le serveur arbitre ; cette page montre, demande et raconte. */
export function Play({ initial, back }: { initial: MatchView; back: string }) {
  const t = useA(), p = t.play, all = useT(), a = useAmbiance(), x = usePartie(initial, back), { v, head, busy, question, outcome, pending } = x, [leaving, setLeaving] = useState(false);
  const panel = useRef<HTMLDivElement>(null), after = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDialogElement>(null);
  // Un mode qui a sa scène en volume la montre quand l'appareil sait le faire. `null` : pas encore essayé.
  const enVolume = !!MODES[initial.mode as SceauxMode], [image, setImage] = useState<ImageVoulue>("auto"), [volume, setVolume] = useState<boolean | null>(enVolume && initial.status !== "FINISHED" ? null : false), [relit, setRelit] = useState(false), { resume, avertit } = x;
  useEffect(() => { if (!enVolume || initial.status === "FINISHED") return; const q = lisImage(); setImage(q); setVolume(q !== "dessin" && saitVolume()); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const choisitImage = (q: ImageVoulue) => { garde(q); setImage(q); setVolume(q !== "dessin" && saitVolume()); dialog.current?.close(); };
  const repli = useCallback(() => { setVolume(false); avertit(t.volume.back2d); }, [t, avertit]);
  // en volume, une réponse entièrement juste laisse vite la place au sceau ; une erreur garde sa correction
  const file = !!volume && !!outcome?.verdict.correct && !relit;
  useEffect(() => {
    if (!outcome) { setRelit(false); return; }
    if (file) { const id = setTimeout(resume, 1100); return () => clearTimeout(id); }
    if (volume) { const f = after.current?.closest(".fiche"); f?.scrollTo({ top: f.scrollTop + after.current!.getBoundingClientRect().top - f.getBoundingClientRect().top - 14, behavior: "smooth" }); } else showCorrection(panel.current, after.current, outcome.review);
  }, [outcome, file, volume]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (x.asking) sheet.current?.scrollTo({ top: 0 }); }, [x.asking]);
  useEffect(() => { if (leaving) dialog.current?.showModal(); }, [leaving]);

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-5 py-20"><p className="ample text-3xl">{p.cancelled}</p><Link href={back} className="galet mt-7">{t.end.other}</Link></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pt-6 pb-14 sm:px-6"><Lobby v={v} busy={pending} onStart={() => x.run(() => startMatchAction(v.id))} onSwitch={() => x.run(() => switchTeamAction(v.id))} onLeave={x.leave} onEnd={() => setTimeout(() => void x.poll(true), 500)} /><div className="mt-5 max-w-xl"><Mot n={x.notice} /></div></main>;

  const ready = v.seats.filter((s) => s.ready).length, good = !!outcome && outcome.verdict.score >= 0.6;
  const feuille = question ? (
    <>
      <div ref={panel} className="mt-1 scroll-mt-4 pb-4">
        <QuestionText q={question} />
        <form id="trace" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); if (!outcome) x.submit(); }}>
          <QuestionFields key={x.stamp} q={question} values={x.values} onChange={x.setValues} disabled={pending || outcome !== null} reviewed={reviewedOf(outcome?.verdict, outcome?.review)} />
          <Mot n={x.notice} />
        </form>
        <HintList hints={question.hints} shown={x.hints} note={all.games.hintNote} />
      </div>
      {outcome && !file ? <div ref={after} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={question.layout === "pairs" || question.layout === "memory"} verdict={outcome.verdict} solution={outcome.solution} review={outcome.review} partLabels={question.parts ? Object.fromEntries(question.parts.map((q) => [q.id, q.label])) : undefined} /></div> : null}
      <div className="mt-auto" /><ActionBar tone={!outcome ? "libre" : outcome.verdict.correct ? "juste" : outcome.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
        {outcome ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={outcome.verdict.correct} score={outcome.verdict.score} size={32} /><b className="ample text-xl !font-semibold">{good ? p.ok : outcome.verdict.score > 0 ? p.half : p.ko}</b></span><button type="button" data-suite className="galet" onClick={() => (file ? setRelit(true) : x.resume())}>{file ? t.volume.see : x.behind ? p.seeRound : p.goOn}</button></>
          : <><button type="submit" form="trace" className="galet max-sm:flex-1" disabled={pending} aria-busy={pending}>{pending ? p.judging : p.send}</button><HintButton used={x.hints} total={question.hints.length} onClick={x.hint} disabled={pending} /></>}
      </ActionBar>
    </>
  ) : null;
  const sortie = leaving ? (
    <dialog ref={dialog} onClose={() => setLeaving(false)} className="voile m-auto max-w-sm px-7 py-7 text-[var(--porcelaine)] backdrop:bg-[#061a1d]/85">
      <p className="ample text-2xl">{p.leave}</p><p className="doux mt-2 leading-snug">{v.access === "SOLO" ? p.leaveSolo : p.leaveSure}</p>
      <div className="mt-6 flex flex-col gap-3"><button type="button" autoFocus className="galet" onClick={() => dialog.current?.close()}>{p.stay}</button>{v.access === "SOLO" ? <Link href={back} className="galet aube">{p.pause}</Link> : null}<button type="button" className="galet creux" disabled={pending} onClick={x.leave}>{p.yesLeave}</button><Son className="justify-center sm:hidden" /></div>
      {enVolume && volume !== null ? <label className="mt-5 block text-sm">{t.volume.image}<select className="mt-1 block min-h-11 w-full rounded-full bg-[var(--abysse)] px-4 text-base font-semibold shadow-[inset_0_0_0_1.5px_rgb(143_192_178/0.5)]" value={volume ? image : "dessin"} onChange={(e) => choisitImage(e.target.value as ImageVoulue)}>{IMAGES.map((q) => <option key={q} value={q}>{t.volume.levels[q]}</option>)}</select></label> : null}
    </dialog>
  ) : null, perdu = x.lost ? <p role="status" className="fixed inset-x-4 top-[4.2rem] z-40 mx-auto max-w-md rounded-full bg-[var(--corail)] px-5 py-2.5 text-center font-semibold text-[#2b0f06]">{p.lost}</p> : null, signaux = v.access !== "SOLO" && v.me !== null ? <Signals v={v} send={(k) => x.run(() => signalAction(v.id, v.turn, k))} busy={pending} /> : null;

  if (volume === null) return <main className="fixed inset-0 bg-[#04090a]" />; // un instant : l'appareil est essayé
  if (volume) return <><EcranAcademie key={image} ref={x.stage} v={v} head={head} model={x.model} hold={x.hold} busy={busy} pending={pending} counting={x.counting} asking={x.asking} done={x.done} draft={x.draft} image={image} report={x.report} complet={complete(v, x.draft)} set={(d) => x.setDraft(d)} joue={(d) => x.run(() => chooseAction(v.id, v.turn, d))} onCounted={() => x.setCounting(false)} onLeave={() => setLeaving(true)} onRepli={repli} onEnd={() => setTimeout(() => void x.poll(true), 4300)} sheet={feuille} sheetRef={sheet} alert={<Mot n={x.notice} />} signals={signaux} finish={x.done ? <Finish v={v} back={back} volume /> : null} />{perdu}{sortie}</>;
  if (x.done) return <main><Finish v={v} back={back} /></main>;
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {x.counting ? <Appel v={v} onDone={() => x.setCounting(false)} /> : null}
      <header className="flex min-h-[3.75rem] items-center gap-2 px-2 sm:px-4">
        <button type="button" onClick={() => setLeaving(true)} aria-label={p.leave} className="grid size-12 shrink-0 place-items-center rounded-full"><svg viewBox="0 0 32 32" className="size-8" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 5.500A12 12 0 1 0 21 26.500" stroke="#8fc0b2" /><path d="M14 16H28M23 11 28 16 23 21" stroke="#f6c9a0" /></svg></button>
        <div className="min-w-0 flex-1 py-1.5"><h1 className="truncate text-[1.12rem] !font-medium sm:text-xl">{v.modeName}</h1><p className="doux mt-0.5 line-clamp-2 text-[0.82rem] leading-tight sm:text-sm">{[p.round(head.round, head.rounds), ...hud(head, t)].join(" · ")}</p></div>
        {v.until && !busy ? <p className="grid size-12 shrink-0 place-items-center rounded-full text-center shadow-[inset_0_0_0_2px_var(--aube)]"><span className="sr-only">{p.left}</span><span className="text-[0.95rem] font-semibold tabular-nums"><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void x.poll(true), 4300)} /></span></p> : null}
        <Son className="max-sm:hidden" />
      </header>
      <div className="flex grow flex-col lg:grid lg:min-h-0 lg:grid-cols-[1.5fr_1fr] lg:pb-3">
        <Stage ref={x.stage} model={x.model} hold={x.hold} sound={a.play} onPick={(c) => x.setDraft((d) => merge(v, d, c))} className="h-[min(45dvh,25rem)] min-h-64 w-full shrink-0 overflow-hidden bg-[var(--nuit)] lg:h-auto lg:min-h-0 lg:rounded-r-[2.5rem]" />
        <div className="relative z-10 -mt-6 grow rounded-t-[1.75rem] bg-[linear-gradient(#12403f,#0b2a2c_16rem)] lg:mx-3 lg:mt-0 lg:min-h-0 lg:overflow-y-auto lg:rounded-[1.75rem]">
          {busy ? (
            <div className="px-5 py-5 sm:px-7" aria-live="polite"><p className="ample text-2xl">{p.report}</p><ul className="mt-3 space-y-2">{x.report.map((l, i) => <li key={`${i}${l}`} className="leve leading-snug" style={{ animationDelay: `${Math.min(i, 8) * 160}ms` }}>{l}</li>)}</ul></div>
          ) : x.asking && question ? (
            <div ref={sheet} className="page leve fixed inset-x-0 top-[3.75rem] bottom-0 z-30 flex flex-col overflow-y-auto rounded-t-[1.75rem] px-4 pt-5 sm:px-7 lg:static lg:z-auto lg:min-h-full lg:overflow-visible lg:rounded-[1.75rem]">
              <p className="text-sm text-encre-3">{p.answer}</p>
              {feuille}
            </div>
          ) : (
            <div className="flex min-h-full flex-col gap-4 px-4 pt-5 sm:px-6">
              {v.relayed ? <p className="rounded-2xl bg-[rgb(246_201_160/0.16)] px-4 py-3 leading-snug">{p.relayed}</p> : null}
              {v.step === "choose" ? (
                <><Choices v={v} d={x.draft} set={(d) => { a.play("geste"); x.setDraft(d); }} /><Mot n={x.notice} /></>
              ) : (
                <div aria-live="polite" className="space-y-3"><p className="ample text-2xl">{v.step === "watch" ? p.watch : v.step === "out" ? p.out : p.wait}</p>{v.seats.length > 1 ? <p className="doux">{p.ready(ready, v.seats.length)}</p> : null}
                  <ul className="flex flex-wrap gap-2.5">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-14 text-center text-[0.72rem] leading-tight transition-opacity", s.ready ? "" : "opacity-40")}><span className={cn("mb-1 block overflow-hidden rounded-full bg-[var(--sarcelle)] px-1 pt-1.5", s.ready && "shadow-[0_0_0_2px_var(--citron)]")}><Eleve look={s.look} team={v.teams ? s.team : undefined} className="aspect-square overflow-hidden" /></span>{s.me ? p.you : s.short}</li>)}</ul><Mot n={x.notice} /></div>
              )}
              {signaux}
              {x.report.length ? <details><summary className="lien cursor-pointer">{p.report}</summary><ul className="space-y-1.5 pb-2">{x.report.map((l, i) => <li key={i} className="doux text-sm leading-snug">{l}</li>)}</ul></details> : v.until ? <p className="doux text-sm">{p.hurry}</p> : null}
              {v.step === "choose" ? <div className="sticky bottom-0 z-10 -mx-4 mt-auto bg-[linear-gradient(transparent,#0b2a2c_1.2rem)] px-4 pt-5 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6"><button type="button" data-valider className="galet w-full !min-h-14 !text-xl" disabled={pending || !complete(v, x.draft)} aria-busy={pending} onClick={x.choose}>{p.confirm}</button></div> : null}
            </div>
          )}
        </div>
      </div>
      {perdu}
      {sortie}
    </main>
  );
}

/** Six phrases toutes prêtes, à la place d'une messagerie. */
function Signals({ v, send, busy }: { v: MatchView; send: (k: number) => void; busy: boolean }) {
  const p = useA().play, sent = v.signals.filter((s) => s.seat === v.me).length;
  return (
    <div>
      {v.signals.length ? <ul className="mb-2 space-y-1.5" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="leve flex items-center gap-2.5 text-sm"><Eleve look={v.seats[s.seat]!.look} className="w-7" /><span><b>{s.seat === v.me ? p.you : v.seats[s.seat]!.short}</b> « {p.signal[s.key]} »</span></li>)}</ul> : null}
      <details><summary className="lien cursor-pointer">{p.signals}</summary><div className="flex flex-wrap gap-2 pt-1 pb-2">{p.signal.map((x, k) => <button key={x} type="button" disabled={busy || sent >= 2 || v.step === "watch"} onClick={() => send(k)} className="grain disabled:opacity-40">{x}</button>)}</div></details>
    </div>
  );
}
