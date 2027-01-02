"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MODES_3D } from "@p2/game/src/royaume-3d/types";
import { Countdown } from "@/components/arena/countdown";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText } from "@/components/learning/question-fields";
import { Alert } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { useU } from "@/i18n/univers-client";
import { cn } from "@/lib/cn";
import { showCorrection } from "@/lib/show-correction";
import { ouvertEn3D } from "@/lib/univers-3d";
import type { MatchView } from "@/server/univers/service";
import { SoundSwitch } from "./ambiance";
import { Pion } from "./art";
import { Carnet } from "./carnet";
import { TOURNOI, complete } from "./choix";
import { Cloture } from "./cloture";
import { usePartie, type Partie } from "./partie";
import { hud } from "./recit";
import { Compte, Salle } from "./salle";
import { Stage } from "./stage";
import { BoutonVersion, ChoixVersion, ReglageVersion, ReglagesJeu, useVersion } from "../volume/version";

/** Une partie, de l'attente autour du plateau au dernier coup : la scène, et le panneau où l'on décide. */
export function Play({ initial, back }: { initial: MatchView; back: string }) {
  const g = usePartie(initial, back), { r, v } = g, p = r.play, [leaving, setLeaving] = useState(false), dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { document.title = `${initial.modeName} | ${r.name}`; }, [initial.modeName, r.name]);
  useEffect(() => { if (leaving) dialog.current?.showModal(); }, [leaving]);
  // 3D ou Classique : au choix de l'élève, sur cet appareil ; la partie et le serveur sont les mêmes
  const jeu = useVersion({ possible: ouvertEn3D(initial.universe) && (MODES_3D as readonly string[]).includes(initial.mode) && initial.status !== "FINISHED", charge: () => import("./volume/ecran").then((x) => x.EcranRoyaume), libre: !g.busy && !g.counting && !g.pending && (!g.behind || !!g.outcome), avance: v.status === "LOBBY" ? () => import("@p2/game/src/royaume-3d").then((x) => x.prechargeRoyaume(g.model)) : null }), volume = jeu.vue === "3d", [relit, setRelit] = useState(false), { outcome, next } = g;
  // en volume, une réponse entièrement juste laisse vite la place au coup ; une erreur garde sa correction
  const file = volume && !!outcome?.verdict.correct && !relit;
  useEffect(() => { if (!outcome) { setRelit(false); return; } if (file) { const id = setTimeout(next, 1100); return () => clearTimeout(id); } }, [outcome, file]); // eslint-disable-line react-hooks/exhaustive-deps
  const alert = g.notice || jeu.mot ? <>{g.notice ? <Alert tone={g.notice.tone}>{g.notice.text}</Alert> : null}{jeu.mot ? <Alert tone="info">{jeu.mot}</Alert> : null}</> : null;

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-4 py-16"><h1 className="text-3xl">{p.cancelled}</h1><Link href={back} className="r-bois r-touche mt-6">{r.end.other}</Link></main>;
  const perdu = g.lost ? <p role="status" className="fixed inset-x-0 top-14 z-40 bg-[var(--cerise)] px-4 py-2 text-center font-bold text-white">{p.lost}</p> : null, sortie = leaving ? (
    <dialog ref={dialog} onClose={() => setLeaving(false)} className="m-auto max-w-sm bg-transparent p-3 backdrop:bg-[#1f0d3d]/80">
      <div className="r-bois px-6 py-6"><h2 className="text-2xl">{p.leave}</h2><p className="mt-2 leading-snug">{v.access === "SOLO" ? p.leaveSolo : p.leaveSure}</p>
        <div className="mt-5 grid gap-2.5"><button type="button" autoFocus className="r-bois r-touche" onClick={() => dialog.current?.close()}>{p.stay}</button>{v.access === "SOLO" ? <Link href={back} className="r-bois r-touche violet">{p.pause}</Link> : null}<button type="button" className="r-bois r-touche rose" disabled={g.pending} onClick={g.leave}>{p.yesLeave}</button><span className="justify-self-center sm:hidden"><SoundSwitch /></span></div>
        <ReglagesJeu jeu={jeu} fait={() => dialog.current?.close()} /></div>
    </dialog>
  ) : null;
  const choix = jeu.demande ? <ChoixVersion choisir={jeu.choisir} /> : null;
  if (jeu.vue === null && v.status === "PLAYING") return <main className="fixed inset-0 bg-[var(--ciel)]">{choix}</main>; // le choix, ou un instant : la 3D arrive
  if (volume && jeu.Ecran && v.status !== "LOBBY") return <><jeu.Ecran key={jeu.image} g={g} image={jeu.image} version={<BoutonVersion jeu={jeu} className="pointer-events-auto" />} onLeave={() => setLeaving(true)} onRepli={jeu.repli} alert={alert} signals={v.access !== "SOLO" && v.me !== null ? <Signals v={v} send={g.signal} busy={g.pending} r={r} /> : null} sheet={g.asking ? <Asked g={g} alert={alert} volume file={file} relit={() => setRelit(true)} /> : null} finish={g.done ? <Cloture v={v} volume /> : null} />{perdu}{sortie}{choix}</>;
  if (g.done) return <main><Cloture v={v} /></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pt-6 pb-14"><Salle v={v} busy={g.pending} onStart={g.start} onSwitch={g.swap} onLeave={g.leave} onEnd={() => setTimeout(() => void g.poll(true), 500)} />{jeu.possible ? <div className="mt-6"><ReglageVersion valeur={jeu.vue} sait={jeu.sait} vient={jeu.vient} choisir={jeu.choisir} /></div> : null}{alert ? <div className="mt-4 max-w-xl">{alert}</div> : null}{choix}</main>;
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {g.counting ? <Compte v={v} onDone={g.counted} /> : null}
      <header className="r-nuit flex min-h-14 items-center gap-1 bg-[var(--encre)] pr-3 text-[var(--ivoire)] sm:pr-5">
        <button type="button" onClick={() => setLeaving(true)} className="grid size-14 shrink-0 place-items-center" aria-label={p.leave}><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d="M11 3 2 12l9 9v-6h11V9H11Z" fill="var(--citron)" /></svg></button>
        <div className="min-w-0 flex-1 py-1.5"><h1 className="truncate text-lg sm:text-xl">{v.modeName}</h1><p className="text-sm leading-tight text-[var(--ciel)]">{v.mode === TOURNOI ? null : `${p.round(g.head.round, g.head.rounds)}, `}{hud(g.head, r).join(", ")}</p></div>
        {v.until && !g.busy ? <p className="r-titre shrink-0 text-3xl text-[var(--citron)] tabular-nums"><span className="sr-only">{p.left}</span><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void g.poll(true), 4300)} /></p> : null}
        <BoutonVersion jeu={jeu} className="shrink-0" /><span className="max-sm:hidden"><SoundSwitch /></span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(24rem,1fr)_1.5fr]">
        <Stage ref={g.stage} model={g.model} hold={g.hold} sound={g.a.play} onPick={g.touch} className="h-[min(45dvh,24rem)] min-h-64 w-full shrink-0 overflow-hidden bg-[var(--ciel)] lg:order-last lg:h-auto lg:min-h-0" />
        <div className="relative min-h-0 flex-1 bg-[var(--ivoire)] lg:overflow-y-auto">
          <i aria-hidden className="r-damier block h-2.5" style={{ "--a": "var(--violet)", "--b": "var(--citron)", "--pas": "1.25rem" } as React.CSSProperties} />
          {g.busy ? <Report lines={g.report} title={p.report} /> : g.asking ? <Asked g={g} alert={alert} /> : (
            <div className="space-y-3.5 px-4 pt-3.5 sm:px-6">
              {v.relayed ? <Alert tone="info">{p.relayed}</Alert> : null}
              {v.step === "choose" ? null : <Waiting v={v} g={g} />}
              {v.me !== null || v.step === "watch" ? <Carnet v={v} d={g.draft} set={g.set} can={v.step === "choose"} /> : null}
              {alert}
              {v.access !== "SOLO" && v.me !== null ? <Signals v={v} send={g.signal} busy={g.pending} r={r} /> : null}
              {g.report.length ? <details><summary className="r-lien cursor-pointer">{p.report}</summary><ul className="space-y-1">{g.report.map((x, i) => <li key={i} className="leading-snug">{x}</li>)}</ul></details> : null}
              {v.until && v.step === "choose" ? <p className="text-sm">{p.hurry}</p> : null}
              {v.step === "choose" ? <div className="sticky bottom-0 z-10 -mx-4 bg-[var(--ivoire)] px-4 pt-2 pb-[max(0.7rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6"><button type="button" data-valider className="r-bois r-touche rose grand w-full" disabled={g.pending || !complete(v, g.draft)} aria-busy={g.pending} onClick={() => g.confirm()}>{p.confirm}</button></div> : <div className="h-6" />}
            </div>
          )}
        </div>
      </div>
      {perdu}
      {sortie}
    </main>
  );
}
function Report({ lines, title }: { lines: string[]; title: string }) {
  return <div className="px-4 py-5 sm:px-6" aria-live="polite"><h2 className="text-xl">{title}</h2><ul className="mt-3 space-y-2">{lines.map((x, i) => <li key={`${i}${x}`} className="r-pose flex gap-3 text-lg leading-snug" style={{ animationDelay: `${Math.min(i, 9) * 170}ms` }}><i aria-hidden className="mt-[0.35em] block size-3 shrink-0 rotate-45 bg-[var(--cerise)]" />{x}</li>)}</ul></div>;
}
function Waiting({ v, g }: { v: MatchView; g: Partie }) {
  const p = g.r.play;
  return <div aria-live="polite"><h2 className="text-xl">{v.step === "watch" ? p.watch : v.step === "out" ? p.out : p.wait}</h2>{v.seats.length > 1 ? <p>{p.ready(v.seats.filter((s) => s.ready).length, v.seats.length)}</p> : null}
    <ul className="mt-2 flex flex-wrap gap-1">{v.seats.map((s) => <li key={s.i} className={cn("w-12 text-center text-[0.7rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-35")}><Pion look={s.look} team={v.teams ? s.team : undefined} /><span className="block truncate">{s.me ? p.you : s.short}</span></li>)}</ul></div>;
}
/** La question du cours. Plein écran sur téléphone : rien ne distrait pendant qu'on réfléchit. */
function Asked({ g, alert, volume, file, relit }: { g: Partie; alert: React.ReactNode; /** Dans la feuille d'un jeu en volume. */ volume?: boolean; /** La réponse est juste : la scène reprend toute seule, sauf si on demande à relire. */ file?: boolean; relit?: () => void }) {
  const { r, question: q, outcome: o } = g, p = r.play, all = useT(), see = useU().f.volume.see, sheet = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), after = useRef<HTMLDivElement>(null);
  useEffect(() => { sheet.current?.scrollTo({ top: 0 }); }, []);
  useEffect(() => { if (!o || file) return; if (!volume) { showCorrection(panel.current, after.current, o.review); return; } const f = after.current?.closest(".fiche"); f?.scrollTo({ top: f.scrollTop + after.current!.getBoundingClientRect().top - f.getBoundingClientRect().top - 14, behavior: "smooth" }); }, [o, file, volume]);
  if (!q) return null;
  const good = !!o && o.verdict.score >= 0.6;
  return (
    <div ref={sheet} className={volume ? "flex min-h-full flex-1 flex-col" : "r-pose fixed inset-x-0 top-14 bottom-0 z-30 flex flex-col overflow-y-auto bg-[var(--ivoire)] px-4 pt-4 sm:px-6 lg:static lg:z-auto lg:min-h-full lg:overflow-visible"}>
      <p className="text-sm font-bold text-encre-3">{p.answer}</p>
      <div ref={panel} className="mt-1 scroll-mt-4 pb-4">
        <QuestionText q={q} />
        <form id="coup" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); g.send(); }}><QuestionFields key={g.stamp} q={q} values={g.values} onChange={g.setValues} disabled={g.pending || !!o} reviewed={reviewedOf(o?.verdict, o?.review)} />{alert}</form>
        <HintList hints={q.hints} shown={g.hints} note={all.games.hintNote} />
      </div>
      {o && !file ? <div ref={after} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={q.layout === "pairs" || q.layout === "memory"} verdict={o.verdict} solution={o.solution} review={o.review} partLabels={q.parts ? Object.fromEntries(q.parts.map((x) => [x.id, x.label])) : undefined} /></div> : null}
      <div className="mt-auto" />
      <ActionBar tone={!o ? "libre" : o.verdict.correct ? "juste" : o.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
        {o ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={o.verdict.correct} score={o.verdict.score} size={32} /><b className="r-titre text-xl">{good ? p.ok : o.verdict.score > 0 ? p.half : p.ko}</b></span><button type="button" data-suite className="r-bois r-touche rose" onClick={file ? relit : g.next}>{file ? see : g.behind ? p.seeRound : p.goOn}</button></>
          : <><button type="submit" form="coup" className="r-bois r-touche rose max-sm:flex-1" disabled={g.pending} aria-busy={g.pending}>{g.pending ? p.judging : p.send}</button><HintButton used={g.hints} total={q.hints.length} onClick={g.hint} disabled={g.pending} /></>}
      </ActionBar>
    </div>
  );
}
/** Des phrases toutes prêtes, à la place d'une messagerie. */
function Signals({ v, send, busy, r }: { v: MatchView; send: (k: number) => void; busy: boolean; r: Partie["r"] }) {
  const p = r.play, sent = v.signals.filter((s) => s.seat === v.me).length;
  return <div>{v.signals.length ? <ul className="space-y-1" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="r-pose flex items-center gap-2 text-sm"><Pion look={v.seats[s.seat]!.look} className="w-7 shrink-0" /><span><b>{s.seat === v.me ? p.you : v.seats[s.seat]!.short}</b> « {p.signal[s.key]} »</span></li>)}</ul> : null}
    <details><summary className="r-lien cursor-pointer">{p.signals}</summary><div className="flex flex-wrap gap-1.5">{p.signal.map((x, k) => <button key={x} type="button" className="r-bois r-tuile" disabled={busy || sent >= 2 || v.step === "watch"} onClick={() => send(k)}>{x}</button>)}</div></details></div>;
}
