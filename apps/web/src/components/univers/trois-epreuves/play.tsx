"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Verdict } from "@p2/pedagogy";
import type { Epreuve, SceneModel } from "@p2/game/src/trois-epreuves/types";
import { answerAction, chooseAction, leaveMatchAction, signalAction, startMatchAction, switchTeamAction } from "@/app/actions/univers";
import { Countdown } from "@/components/arena/countdown";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { MathText } from "@/components/learning/math-text";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import { Alert } from "@/components/ui/card";
import { useLocale, useT } from "@/i18n/client";
import { useE } from "@/i18n/trois-epreuves-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import { showCorrection } from "@/lib/show-correction";
import type { Review } from "@/server/learning/review";
import type { MatchView } from "@/server/univers/service";
import { SoundSwitch, useAmbiance } from "./ambiance";
import { Tete, echarpeDe } from "./art";
import { Choices, complete, forced, merge, type Draft } from "./choices";
import { Finish } from "./finish";
import { Depart, Lobby } from "./lobby";
import { hud, narrate } from "./narration";
import { Stage, type StageRef } from "./stage";
import { IMAGES, garde, lisImage, saitVolume, type ImageVoulue } from "../volume/image";
import { EcranEpreuves } from "./volume/ecran";
import { MODES } from "./volume/modes";

type Outcome = { verdict: Verdict; solution: string[]; review: Review };
const lastTurn = (v: MatchView) => v.log.at(-1)?.turn ?? 0;

/** Une épreuve, du pied de la tour à la fin. Le serveur arbitre ; cette page montre, demande et raconte. */
export function Play({ initial, back }: { initial: MatchView; back: string }) {
  const t = useE(), lang = useLocale(), p = t.play, all = useT(), tp = all.player, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition();
  const [v, setV] = useState(initial), [told, setTold] = useState(() => lastTurn(initial)), [busy, setBusy] = useState(false), [report, setReport] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft>(() => forced(initial)), [question, setQuestion] = useState(initial.question), [copy, setCopy] = useState(initial.copy), [values, setValues] = useState(() => initialValues(initial.question)), [fair, setFair] = useState<boolean | null>(null), [hints, setHints] = useState(0), [outcome, setOutcome] = useState<Outcome | null>(null);
  const [notice, setNotice] = useState<{ tone: "attention" | "erreur"; text: string } | null>(null), [lost, setLost] = useState(false), [leaving, setLeaving] = useState(false), [counting, setCounting] = useState(initial.status === "PLAYING" && initial.turn === 1 && initial.step === "choose");
  const stage = useRef<StageRef>(null), panel = useRef<HTMLDivElement>(null), after = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDialogElement>(null), ver = useRef(initial.version), polls = useRef(0), sending = useRef(false), was = useRef(initial.status);
  // Un mode qui a sa scène en volume la montre quand l'appareil sait le faire. `null` : pas encore essayé.
  const enVolume = !!MODES[initial.mode as Epreuve], [image, setImage] = useState<ImageVoulue>("auto"), [volume, setVolume] = useState<boolean | null>(enVolume && initial.status !== "FINISHED" ? null : false), [relit, setRelit] = useState(false);
  useEffect(() => { if (!enVolume || initial.status === "FINISHED") return; const x = lisImage(); setImage(x); setVolume(x !== "dessin" && saitVolume()); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const choisitImage = (x: ImageVoulue) => { garde(x); setImage(x); setVolume(x !== "dessin" && saitVolume()); dialog.current?.close(); };
  const repli = useCallback(() => { setVolume(false); setNotice({ tone: "attention", text: t.volume.back2d }); }, [t]);

  const accept = useCallback((n: MatchView) => {
    if (n.version < ver.current) return; // une réponse plus ancienne, arrivée en retard
    ver.current = n.version; if (was.current === "LOBBY" && n.status === "PLAYING") setCounting(true);
    was.current = n.status; setV(n); setLost(false);
  }, []);
  // nouvelle manche ou nouvelle question : on repart d'un choix vierge, jamais pendant une correction
  const stamp = `${v.turn}/${v.step === "answer"}`;
  useEffect(() => { if (outcome) return; setQuestion(v.question); setCopy(v.copy); setFair(null); setValues(initialValues(v.question)); setHints(0); setNotice(null); setDraft(forced(v)); }, [stamp, outcome === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const brief = useCallback((code: string) => shortSubject(code, v.subjects[code] ?? code, lang), [v.subjects, lang]);
  const model = useMemo((): SceneModel => ({ mode: v.mode as Epreuve, world: v.world, seats: v.seats.map(({ i, short, look, me, team, ready }) => ({ i, short, look, me, team, ready })), me: v.me, can: v.step === "choose" && !busy, pick: v.step === "choose" ? draft : v.choice, picks: v.picks, subjects: Object.fromEntries(Object.keys(v.subjects).map((k) => [k, brief(k)])), words: t.words }), [v, draft, busy, t, brief]);
  const behind = lastTurn(v) > told, hold = behind || busy, shown = useRef(initial);
  // l'en-tête ne devance pas le récit : il garde l'état d'avant tant que la manche n'est pas racontée
  if (!hold) shown.current = v;
  const head = hold ? shown.current : v;

  // la manche est jouée : la scène la raconte sur le décor d'avant, puis montre la suite
  useEffect(() => {
    if (!behind || busy || outcome || counting) return;
    const fresh = v.log.filter((l) => l.turn > told), lines = fresh.flatMap((l) => narrate(shown.current.world ? { ...v, world: shown.current.world } : v, l.events, t, brief));
    setBusy(true); setReport(lines.length ? lines : [p.quiet]);
    const next: SceneModel = { ...model, can: v.step === "choose", pick: v.step === "choose" ? forced(v) : null };
    void (stage.current?.play(fresh.at(-1)!.events, next) ?? Promise.resolve()).finally(() => { setTold(lastTurn(v)); setBusy(false); });
  }, [behind, busy, outcome, counting]); // eslint-disable-line react-hooks/exhaustive-deps

  // on relit la partie : souvent quand on attend, rarement quand on réfléchit
  const watching = v.status === "LOBBY" || (v.status === "PLAYING" && (v.step === "wait" || v.step === "out" || v.step === "watch")), alone = v.status === "PLAYING" && v.access === "SOLO";
  const poll = useCallback(async (full = false) => {
    if (document.visibilityState !== "visible" || sending.current) return;
    try {
      const r = await fetch(`/api/parties/${v.id}${full ? "" : `?v=${ver.current}`}`, { cache: "no-store" });
      if (r.status === 401) { window.location.href = "/connexion"; return; }
      // une réponse est partie : c'est la sienne qui fait foi, sinon la manche suivante cacherait la correction
      if (r.status === 200) { const n = (await r.json()) as MatchView; if (!sending.current) accept(n); } else setLost(r.status !== 204);
    } catch { setLost(true); }
  }, [v.id, accept]);
  useEffect(() => {
    if (v.status === "FINISHED" || v.status === "CANCELLED" || (alone && !watching)) return;
    const id = setInterval(() => void poll(++polls.current % 3 === 0), watching ? 2500 : 6000), wake = () => void poll(true);
    document.addEventListener("visibilitychange", wake); window.addEventListener("online", wake);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [watching, alone, v.status, poll]);

  const run = (f: () => Promise<{ ok: true; view: MatchView } | { ok: false; error: string; reload?: boolean }>) => go(async () => {
    setNotice(null);
    try { const r = await f(); if (r.ok) accept(r.view); else { setNotice({ tone: "erreur", text: r.error }); if (r.reload) await poll(true); } } catch { setNotice({ tone: "erreur", text: tp.networkError }); }
  });
  const submit = () => {
    if (!question) return;
    if (copy ? fair === null : !allFilled(question, values)) { setNotice({ tone: "attention", text: copy ? p.judge : tp.fillAll }); return; }
    setNotice(null); sending.current = true;
    go(async () => {
      try {
        const r = await answerAction({ id: v.id, turn: v.turn, answer: copy ? { fair } : answerOf(question, values), hintsUsed: hints }); sending.current = false;
        if (!r.ok) { setNotice({ tone: "erreur", text: r.error }); if (r.reload) await poll(true); return; }
        if ("unreadable" in r) { setNotice({ tone: "attention", text: r.unreadable }); return; }
        a.play(r.verdict.score >= 0.6 ? "juste" : "rate"); setOutcome(r); if (r.view) accept(r.view);
      } catch { setNotice({ tone: "erreur", text: tp.networkError }); } finally { sending.current = false; }
    });
  };
  useEffect(() => { document.title = `${v.modeName} · ${t.name}`; }, [v.modeName, t]);
  // en volume, une réponse entièrement juste laisse vite la place au saut ; une erreur garde sa correction
  const file = !!volume && !!outcome?.verdict.correct && !relit;
  useEffect(() => { if (!outcome) { setRelit(false); return; } if (file) { const id = setTimeout(() => setOutcome(null), 1100); return () => clearTimeout(id); } if (volume) { const f = after.current?.closest(".fiche"); f?.scrollTo({ top: f.scrollTop + after.current!.getBoundingClientRect().top - f.getBoundingClientRect().top - 20, behavior: "smooth" }); } else showCorrection(panel.current, after.current, outcome.review); }, [outcome, file, volume]);
  const asking = !!question && (v.step === "answer" || !!outcome) && !busy;
  useEffect(() => { if (asking) sheet.current?.scrollTo({ top: 0 }); }, [asking]);
  useEffect(() => { if (leaving) dialog.current?.showModal(); }, [leaving]);

  const leave = () => go(async () => { await leaveMatchAction(v.id).catch(() => null); router.push(back); });
  const alert = notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null, done = v.status === "FINISHED" && !behind && !busy && !outcome, good = !!outcome && outcome.verdict.score >= 0.6;

  const feuille = question ? (
    <>
      <p className="pinceau text-2xl text-[#a93f14]">{copy ? p.judge : p.answer}</p>
      <div ref={panel} className="mt-1 scroll-mt-4 pb-4">
        <QuestionText q={question} />
        <form id="coup" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); if (!outcome) submit(); }}>
          {copy ? <Copie lines={copy} fair={fair} set={setFair} off={pending || outcome !== null} t={t} />
            : <QuestionFields key={stamp} q={question} values={values} onChange={setValues} disabled={pending || outcome !== null} reviewed={reviewedOf(outcome?.verdict, outcome?.review)} />}
          {alert}
        </form>
        <HintList hints={question.hints} shown={hints} note={all.games.hintNote} />
      </div>
      {outcome && !file ? <div ref={after} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={question.layout === "pairs" || question.layout === "memory"} verdict={outcome.verdict} solution={outcome.solution} review={outcome.review} partLabels={question.parts ? Object.fromEntries(question.parts.map((x) => [x.id, x.label])) : undefined} /></div> : null}
      <div className="mt-auto" /><ActionBar tone={!outcome ? "libre" : outcome.verdict.correct ? "juste" : outcome.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
        {outcome ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={outcome.verdict.correct} score={outcome.verdict.score} size={32} /><b className="pinceau text-2xl">{good ? p.ok : outcome.verdict.score > 0 ? p.half : p.ko}</b></span><button type="button" data-suite className="galet" onClick={() => (file ? setRelit(true) : setOutcome(null))}>{file ? t.volume.see : behind ? p.seeRound : p.goOn}</button></>
          : <><button type="submit" form="coup" className="galet max-sm:flex-1" disabled={pending} aria-busy={pending}>{pending ? p.judging : p.send}</button><HintButton used={hints} total={question.hints.length} onClick={() => setHints((h) => h + 1)} disabled={pending} /></>}
      </ActionBar>
    </>
  ) : null;
  const sortie = leaving ? (
    <dialog ref={dialog} onClose={() => setLeaving(false)} aria-label={p.leave} className="m-auto w-[min(92vw,27rem)] overflow-visible bg-transparent px-3 text-encre backdrop:bg-[#1b2a2f]/70">
      <div className="rouleau"><p className="pinceau text-4xl">{p.leave}</p><p className="mt-2 leading-snug">{alone ? p.leaveSolo : p.leaveSure}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3"><button type="button" className="galet" onClick={() => dialog.current?.close()}>{p.stay}</button>{alone ? <Link href={back} className="galet vert">{p.pause}</Link> : null}<button type="button" className="lien px-2" onClick={leave} disabled={pending}>{p.yesLeave}</button></div>
        {enVolume && volume !== null ? <label className="mt-4 flex items-center gap-3 font-bold">{t.volume.image}<select className="min-h-11 flex-1 rounded-lg border-2 border-encre bg-white px-2" value={volume ? image : "dessin"} onChange={(e) => choisitImage(e.target.value as ImageVoulue)}>{IMAGES.map((x) => <option key={x} value={x}>{t.volume.levels[x]}</option>)}</select></label> : null}
        <div className="mt-3 border-t-2 border-trait pt-1 sm:hidden"><SoundSwitch /></div></div>
    </dialog>
  ) : null;
  const perdu = lost ? <p role="status" className="fixed inset-x-0 top-12 z-40 bg-[#a93f14] px-4 py-2 text-center font-bold text-white">{p.lost}</p> : null, signaux = v.access !== "SOLO" && v.me !== null ? <Signals v={v} send={(k) => run(() => signalAction(v.id, v.turn, k))} busy={pending} /> : null;

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-5 py-16"><div className="rouleau"><p className="pinceau text-4xl">{p.cancelled}</p><Link href={back} className="galet mt-6">{t.end.other}</Link></div></main>;
  if (volume === null && v.status === "PLAYING") return <main className="fixed inset-0 bg-[#a8cbbb]" />; // un instant : l'appareil est essayé
  if (volume && v.status !== "LOBBY") return <><EcranEpreuves key={image} complet={complete(v, draft)} ref={stage} v={v} head={head} model={model} hold={hold} busy={busy} pending={pending} counting={counting} asking={asking} done={done} draft={draft} image={image} report={report} set={setDraft} fire={(d) => run(() => chooseAction(v.id, v.turn, d))} onCounted={() => setCounting(false)} onLeave={() => setLeaving(true)} onRepli={repli} onEnd={() => setTimeout(() => void poll(true), 4300)} sheet={feuille} sheetRef={sheet} alert={alert} signals={signaux} finish={done ? <Finish v={v} volume /> : null} />{perdu}{sortie}</>;
  if (done) return <main><Finish v={v} /></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pb-14"><Lobby v={v} busy={pending} onStart={() => run(() => startMatchAction(v.id))} onSwitch={() => run(() => switchTeamAction(v.id))} onLeave={leave} onEnd={() => setTimeout(() => void poll(true), 500)} />{alert ? <div className="mt-4 max-w-xl">{alert}</div> : null}</main>;
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {counting ? <Depart v={v} onDone={() => setCounting(false)} /> : null}
      <header className="sombre flex min-h-[3.9rem] items-center gap-2 border-b-4 border-encre bg-[var(--nuit)] px-1.5 text-[#fffaf0] sm:px-4">
        <button type="button" onClick={() => setLeaving(true)} aria-label={p.leave} className="grid size-12 shrink-0 place-items-center"><svg viewBox="0 0 28 28" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 24 14 4 25 24M10 24V17C10 13 18 13 18 17V24M5 24H23" /></svg></button>
        <div className="min-w-0 flex-1 py-1.5 leading-tight"><h1 className="truncate text-2xl">{v.modeName}</h1><p className="text-sm leading-tight">{p.round(head.round, head.rounds)}{head.world ? hud(head, t).map((x) => <span key={x}>, {x}</span>) : null}</p></div>
        {v.until && !busy ? <p className="shrink-0 text-right leading-none"><span className="sr-only">{p.left}</span><span className="pinceau text-3xl text-[#ffd277]"><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void poll(true), 4300)} /></span></p> : null}
        <span className="max-sm:hidden"><SoundSwitch dark /></span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[1.45fr_1fr]">
        <Stage ref={stage} model={model} hold={hold} sound={a.play} onPick={(c) => setDraft((d) => merge(v, d, c))} className="h-[min(47dvh,25rem)] min-h-64 w-full shrink-0 overflow-hidden border-b-4 border-encre bg-[var(--celadon)] lg:h-auto lg:min-h-0 lg:border-r-4 lg:border-b-0" />
        <div className="relative min-h-0 flex-1 bg-[var(--papier)] lg:overflow-y-auto">
          {busy ? (
            <div className="px-4 py-4 sm:px-6" aria-live="polite"><p className="pinceau text-3xl">{p.report}</p><ul className="mt-2 space-y-1.5">{report.map((x, i) => <li key={`${i}${x}`} className="leve leading-snug" style={{ animationDelay: `${Math.min(i, 8) * 160}ms` }}>{x}</li>)}</ul></div>
          ) : asking ? (
            <div ref={sheet} className="leve fixed inset-x-0 top-[3.9rem] bottom-0 z-30 flex flex-col overflow-y-auto bg-[var(--papier)] px-4 pt-4 sm:px-6 lg:static lg:z-auto lg:min-h-full lg:overflow-visible">
              {feuille}
            </div>
          ) : (
            <div className="space-y-4 px-4 py-4 sm:px-6">
              {v.relayed ? <Alert tone="info">{p.relayed}</Alert> : null}
              {v.step === "choose" ? (
                <><Choices v={v} d={draft} set={(d) => { a.play("pose"); setDraft(d); }} />{alert}
                  <div className="sticky bottom-0 z-10 -mx-4 bg-[var(--papier)] px-4 pt-1.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6"><button type="button" data-valider className="galet w-full !min-h-14 !text-2xl" disabled={pending || !complete(v, draft)} aria-busy={pending} onClick={() => run(() => chooseAction(v.id, v.turn, draft))}>{p.confirm}</button></div></>
              ) : (
                <div aria-live="polite" className="space-y-3"><p className="pinceau text-3xl">{v.step === "watch" ? p.watch : v.step === "out" ? (v.mode === "eliminatoires" ? t.act.waitDuel : p.out) : p.wait}</p>{v.seats.length > 1 ? <p className="font-bold">{p.ready(v.seats.filter((s) => s.ready).length, v.seats.length)}</p> : null}
                  <ul className="flex flex-wrap gap-2">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-14 text-center text-[0.68rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Tete look={s.look} echarpe={echarpeDe(v, s)} />{s.me ? p.you : s.short}</li>)}</ul>{alert}</div>
              )}
              {signaux}
              {report.length ? <details><summary className="min-h-11 cursor-pointer py-2 font-bold underline decoration-2 underline-offset-4">{p.report}</summary><ul className="space-y-1">{report.map((x, i) => <li key={i} className="text-sm leading-snug">{x}</li>)}</ul></details> : v.until ? <p className="text-sm text-encre-2">{p.hurry}</p> : null}
            </div>
          )}
        </div>
      </div>
      {perdu}
      {sortie}
    </main>
  );
}

/** La copie d'un autre : on lit ligne par ligne, puis on tranche. */
function Copie({ lines, fair, set, off, t }: { lines: { gauche: string; droite: string }[]; fair: boolean | null; set: (f: boolean) => void; off: boolean; t: ReturnType<typeof useE> }) {
  const p = t.play;
  return (
    <div>
      <p className="text-sm text-encre-2">{p.judgeHint}</p>
      <ul className="tablette mt-2 divide-y-2 divide-trait px-4 py-1 [--fond:#fffaf0]">{lines.map((l, i) => <li key={i} className="flex flex-wrap items-baseline gap-x-3 py-2 leading-snug">{l.gauche ? <span className={/^\d+$/.test(l.gauche) ? "w-6 shrink-0 tabular-nums" : "min-w-24 flex-1"}><MathText>{l.gauche}</MathText></span> : null}<b className={l.gauche ? "flex-1" : "w-full text-center text-xl"}><MathText>{l.droite}</MathText></b></li>)}</ul>
      <div role="radiogroup" aria-label={p.judge} className="mt-4 grid grid-cols-2 gap-3">{([true, false] as const).map((x) => <button key={String(x)} type="button" role="radio" aria-checked={fair === x} data-juge={String(x)} disabled={off} onClick={() => set(x)} className="jeton !min-h-14 justify-center aria-checked:bg-[var(--kaki)] text-center">{x ? p.fair : p.unfair}</button>)}</div>
    </div>
  );
}

/** Des phrases toutes prêtes, visibles des autres élèves : pas de messagerie à surveiller. */
function Signals({ v, send, busy }: { v: MatchView; send: (k: number) => void; busy: boolean }) {
  const { play: p, quote: q } = useE(), sent = v.signals.filter((s) => s.seat === v.me).length;
  return (
    <div>
      {v.signals.length ? <ul className="mb-2 space-y-1" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="leve flex items-center gap-2 text-sm"><Tete look={v.seats[s.seat]!.look} echarpe={echarpeDe(v, v.seats[s.seat]!)} className="w-9" /><span><b>{s.seat === v.me ? p.you : v.seats[s.seat]!.short}</b> {q(p.signal[s.key]!)}</span></li>)}</ul> : null}
      <details><summary className="min-h-11 cursor-pointer py-2 font-bold underline decoration-2 underline-offset-4">{p.signals}</summary><div className="flex flex-wrap gap-1.5">{p.signal.map((x, k) => <button key={x} type="button" disabled={busy || sent >= 2 || v.step === "watch"} onClick={() => send(k)} className="jeton">{x}</button>)}</div></details>
    </div>
  );
}
