"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Verdict } from "@p2/pedagogy";
import type { ModeEcole, SceneModel } from "@p2/game/src/ecole-des-jeux/types";
import { answerAction, chooseAction, leaveMatchAction, signalAction, startMatchAction, stopWatchingAction, switchTeamAction } from "@/app/actions/univers";
import { Countdown } from "@/components/arena/countdown";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import { Alert } from "@/components/ui/card";
import { useLocale, useT } from "@/i18n/client";
import { mets } from "@/i18n/ecole";
import { useE } from "@/i18n/ecole-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import { showCorrection } from "@/lib/show-correction";
import type { Review } from "@/server/learning/review";
import type { MatchView } from "@/server/univers/service";
import { SonsReglage, useAmbiance } from "./ambiance";
import { Visage } from "./art";
import { complete, debut, merge, type Draft } from "./choix";
import { Choices } from "./choices";
import { Finish } from "./finish";
import { Lobby, Ouverture } from "./lobby";
import { etat, pl, raconter, releveDe } from "./narration";
import { Stage, type StageRef } from "./stage";

type Outcome = { verdict: Verdict; solution: string[]; review: Review };
/** Un brouillon ne vaut que pour la manche où il a été commencé. */
const manche = (v: MatchView) => `${v.status}/${v.turn}`;
const lastTurn = (v: MatchView) => v.log.at(-1)?.turn ?? 0;

/** Une partie, du salon à la fin. Le serveur arbitre ; cette page montre, demande et raconte. */
export function Play({ initial, back }: { initial: MatchView; back: string }) {
  const lang = useLocale(), t = useE(), p = t.play, all = useT(), tp = all.player, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition();
  const [v, setV] = useState(initial), [told, setTold] = useState(() => lastTurn(initial)), [busy, setBusy] = useState(false), [report, setReport] = useState<string[]>([]);
  const [garde, setGarde] = useState<{ de: string; d: Draft }>(() => ({ de: manche(initial), d: debut(initial) })), [question, setQuestion] = useState(initial.question), [values, setValues] = useState(() => initialValues(initial.question)), [hints, setHints] = useState(0), [outcome, setOutcome] = useState<Outcome | null>(null);
  const [notice, setNotice] = useState<{ tone: "attention" | "erreur"; text: string } | null>(null), [lost, setLost] = useState(false), [leaving, setLeaving] = useState(false), [counting, setCounting] = useState(initial.status === "PLAYING" && initial.turn === 1 && initial.step === "choose");
  const cle = manche(v), draft = useMemo(() => (garde.de === cle ? garde.d : debut(v)), [garde, cle]); // eslint-disable-line react-hooks/exhaustive-deps
  const setDraft = (x: Draft | ((d: Draft) => Draft)) => setGarde((g) => ({ de: cle, d: typeof x === "function" ? x(g.de === cle ? g.d : debut(v)) : x }));
  const stage = useRef<StageRef>(null), panel = useRef<HTMLDivElement>(null), after = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDialogElement>(null), ver = useRef(initial.version), polls = useRef(0), sending = useRef(false), was = useRef(initial.status);

  const accept = useCallback((n: MatchView) => {
    if (n.version < ver.current) return; // une réponse plus ancienne, arrivée en retard
    ver.current = n.version;
    if (was.current === "LOBBY" && n.status === "PLAYING") setCounting(true);
    was.current = n.status; setV(n); setLost(false);
  }, []);
  // nouvelle manche ou nouvelle question : on repart d'un ordre vierge, jamais pendant une correction
  const stamp = `${v.turn}/${v.step === "answer"}`;
  useEffect(() => { if (outcome) return; setQuestion(v.question); setValues(initialValues(v.question)); setHints(0); setNotice(null); }, [stamp, outcome === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const model = useMemo((): SceneModel => ({ mode: v.mode as ModeEcole, world: v.world, seats: v.seats.map(({ i, short, look, me, team, ready }) => ({ i, short, look, me, team, ready })), me: v.me, can: v.step === "choose" && !busy, pick: v.step === "choose" ? draft : v.choice, picks: v.picks, subjects: Object.fromEntries(Object.entries(v.subjects).map(([k, n]) => [k, shortSubject(k, n, lang)])), mots: t.mots }), [v, draft, busy, t, lang]);
  const behind = lastTurn(v) > told, hold = behind || busy, told0 = useRef(initial);
  // l'en-tête ne dévance pas le récit : il garde l'état d'avant tant que la manche n'est pas racontée
  if (!hold) told0.current = v;
  const head = hold ? told0.current : v;

  // la manche est jouée : la scène la raconte, puis montre la suite
  useEffect(() => {
    if (!behind || busy || outcome || counting) return;
    const fresh = v.log.filter((l) => l.turn > told), lines = fresh.flatMap((l) => raconter(v, l.events, t));
    setBusy(true); setReport(lines.length ? lines : [p.quiet]);
    const next: SceneModel = { ...model, can: v.step === "choose", pick: v.step === "choose" ? debut(v) : null };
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
    if (!allFilled(question, values)) { setNotice({ tone: "attention", text: tp.fillAll }); return; }
    setNotice(null); sending.current = true;
    go(async () => {
      try {
        const r = await answerAction({ id: v.id, turn: v.turn, answer: answerOf(question, values), hintsUsed: hints }); sending.current = false;
        if (!r.ok) { setNotice({ tone: "erreur", text: r.error }); if (r.reload) await poll(true); return; }
        if ("unreadable" in r) { setNotice({ tone: "attention", text: r.unreadable }); return; }
        a.play(r.verdict.score >= 0.6 ? "juste" : "rate"); setOutcome(r); if (r.view) accept(r.view);
      } catch { setNotice({ tone: "erreur", text: tp.networkError }); } finally { sending.current = false; }
    });
  };
  useEffect(() => { if (outcome) showCorrection(panel.current, after.current, outcome.review); }, [outcome]);
  const asking = !!question && (v.step === "answer" || !!outcome) && !busy;
  useEffect(() => { if (asking) sheet.current?.scrollTo({ top: 0 }); }, [asking]);
  useEffect(() => { if (leaving) dialog.current?.showModal(); }, [leaving]);

  const voyeur = v.me === null && back.startsWith("/univers"), leave = () => go(async () => { await (voyeur ? stopWatchingAction : leaveMatchAction)(v.id).catch(() => null); router.push(back); });
  const alert = notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null, done = v.status === "FINISHED" && !behind && !busy && !outcome, ready = v.seats.filter((s) => s.ready).length;
  const good = outcome ? outcome.verdict.score >= 0.6 : false;

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-4 py-16"><p className="titre text-3xl">{p.cancelled}</p><Link href={back} className="plaque mt-6">{t.end.other}</Link></main>;
  if (done) return <main><Finish v={v} /></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pt-6 pb-14"><Lobby v={v} busy={pending} onStart={() => run(() => startMatchAction(v.id))} onSwitch={() => run(() => switchTeamAction(v.id))} onLeave={leave} onEnd={() => setTimeout(() => void poll(true), 500)} />{alert ? <div className="mt-4 max-w-xl">{alert}</div> : null}</main>;
  const comptes = releveDe(v), regles = t.modes[v.mode];
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {counting ? <Ouverture v={v} onDone={() => setCounting(false)} /> : null}
      <header className="laque flex min-h-[3.75rem] items-center gap-2 px-2 sm:px-4">
        <button type="button" onClick={() => setLeaving(true)} aria-label={voyeur ? p.stopWatch : p.leave} className="grid size-12 shrink-0 place-items-center"><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d="M4 3H15V21H4Z" fill="none" stroke="#dcb653" strokeWidth="2" /><path d="M11 12H22M18 8 22 12 18 16" fill="none" stroke="#eef5ee" strokeWidth="2" /></svg></button>
        <div className="min-w-0 flex-1 py-1.5 leading-tight"><h1 className="truncate text-lg sm:text-xl">{v.modeName}</h1><p className="text-sm leading-tight text-[#cfe0d6]">{mets(p.round, { a: head.round, b: head.rounds })}{etat(head, t).map((x) => <span key={x}>, {x}</span>)}{v.watchers ? <span>, {pl(t, p.watchers, v.watchers)}</span> : null}</p></div>
        {v.until && !busy ? <p className="shrink-0 text-right leading-none"><span className="sr-only">{p.left}</span><span className="titre text-2xl text-[var(--or)]"><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void poll(true), 4300)} /></span></p> : null}
        <span className="max-sm:hidden"><SonsReglage sombre /></span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[1.45fr_1fr]">
        <Stage ref={stage} model={model} hold={hold} sound={a.play} onPick={(c) => setDraft((d) => merge(v, d, c))} className="h-[min(46dvh,25rem)] min-h-64 w-full shrink-0 overflow-hidden bg-[var(--nuit)] lg:h-auto lg:min-h-0" />
        <div className="relative min-h-0 flex-1 bg-[var(--papier)] lg:overflow-y-auto">
          {busy ? (
            <div className="px-4 py-4 sm:px-6" aria-live="polite"><p className="titre text-xl">{p.report}</p><ul className="mt-2 space-y-1.5">{report.map((x, i) => <li key={`${i}${x}`} className="pose leading-snug" style={{ animationDelay: `${Math.min(i, 8) * 160}ms` }}>{x}</li>)}</ul></div>
          ) : asking ? (
            <div ref={sheet} className="pose fixed inset-x-0 top-[3.75rem] bottom-0 z-30 flex flex-col overflow-y-auto bg-[var(--clair)] px-4 pt-4 sm:px-6 lg:static lg:z-auto lg:min-h-full lg:overflow-visible">
              <p className="text-sm font-bold text-encre-3">{p.answer}</p>
              <div ref={panel} className="mt-1 scroll-mt-4 pb-4">
                <QuestionText q={question} />
                <form id="coup" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); if (!outcome) submit(); }}>
                  <QuestionFields key={stamp} q={question} values={values} onChange={setValues} disabled={pending || outcome !== null} reviewed={reviewedOf(outcome?.verdict, outcome?.review)} />
                  {alert}
                </form>
                <HintList hints={question.hints} shown={hints} note={all.games.hintNote} />
              </div>
              {outcome ? <div ref={after} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={question.layout === "pairs" || question.layout === "memory"} verdict={outcome.verdict} solution={outcome.solution} review={outcome.review} partLabels={question.parts ? Object.fromEntries(question.parts.map((x) => [x.id, x.label])) : undefined} /></div> : null}
              <div className="mt-auto" /><ActionBar tone={!outcome ? "libre" : outcome.verdict.correct ? "juste" : outcome.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
                {outcome ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={outcome.verdict.correct} score={outcome.verdict.score} size={32} /><b className="titre text-xl">{good ? p.ok : outcome.verdict.score > 0 ? p.half : p.ko}</b></span><button type="button" data-suite className="plaque" onClick={() => setOutcome(null)}>{behind ? p.seeRound : p.goOn}</button></>
                  : <><button type="submit" form="coup" className="plaque max-sm:flex-1" disabled={pending} aria-busy={pending}>{pending ? p.judging : p.send}</button><HintButton used={hints} total={question.hints.length} onClick={() => setHints((h) => h + 1)} disabled={pending} /></>}
              </ActionBar>
            </div>
          ) : (
            <div className="space-y-4 px-4 py-4 sm:px-6">
              {v.relayed ? <Alert tone="info">{p.relayed}</Alert> : null}
              {v.step === "choose" ? (
                <><Choices v={v} d={draft} set={(d) => { a.play("carte"); setDraft(d); }} />{alert}
                  <div className="sticky bottom-0 z-10 -mx-4 bg-[var(--papier)] px-4 pt-1.5 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6"><button type="button" data-valider className="plaque prune w-full !min-h-14 !text-xl" disabled={pending || !complete(v, draft)} aria-busy={pending} onClick={() => run(() => chooseAction(v.id, v.turn, draft))}>{p.confirm}</button></div></>
              ) : (
                <div aria-live="polite" className="space-y-3"><p className="titre text-xl">{v.step === "watch" ? p.watch : v.step === "out" ? p.out : p.wait}</p>{v.step === "watch" ? <p className="text-sm">{p.watchNote}</p> : null}{v.seats.length > 1 ? <p className="font-bold">{mets(p.ready, { a: ready, b: v.seats.length })}</p> : null}
                  <ul className="flex flex-wrap gap-2.5">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-14 text-center text-xs leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-45")}><Visage look={s.look} camp={v.teams ? s.team : undefined} />{s.me ? p.you : s.short}</li>)}</ul>{alert}</div>
              )}
              {v.access !== "SOLO" && v.me !== null ? <Phrases v={v} send={(k) => run(() => signalAction(v.id, v.turn, k))} busy={pending} /> : null}
              {report.length ? <details><summary className="lien">{p.report}</summary><ul className="space-y-1">{report.map((x, i) => <li key={i} className="text-sm leading-snug">{x}</li>)}</ul></details> : v.until ? <p className="text-sm text-encre-2">{p.hurry}</p> : null}
              {comptes.length ? <details><summary className="lien">{p.releve}</summary><ul className="max-w-md text-sm">{comptes.map((c, i) => <li key={i} className="flex justify-between gap-4 border-b border-trait py-1"><span>{t.releve[c.x] ?? t.mots[`lot-${c.x}`] ?? c.x}</span><b className="tabular-nums">{c.n > 0 ? "+" : "−"}{Math.abs(c.n)}</b></li>)}</ul></details> : null}
              {regles ? <details><summary className="lien">{p.rules}</summary><ol className="max-w-prose list-decimal space-y-1 pl-5 text-sm">{regles.etapes.map((x) => <li key={x}>{x}</li>)}</ol></details> : null}
            </div>
          )}
        </div>
      </div>
      {lost ? <p role="status" className="fixed inset-x-0 top-12 z-40 bg-[var(--prune)] px-4 py-2 text-center font-bold text-[#f3f8f3]">{p.lost}</p> : null}
      {leaving ? (
        <dialog ref={dialog} onClose={() => setLeaving(false)} className="feuillet m-auto max-w-sm px-6 py-6 text-encre backdrop:bg-[#0a1f1c]/80">
          <p className="titre text-2xl">{voyeur ? p.stopWatch : p.leave}</p>{voyeur ? null : <p className="mt-2 leading-snug">{v.access === "SOLO" ? p.leaveSolo : p.leaveSure}</p>}
          <div className="mt-5 flex flex-col gap-3"><button type="button" autoFocus className="plaque" onClick={() => dialog.current?.close()}>{p.stay}</button>{v.access === "SOLO" && !voyeur ? <Link href={back} className="plaque pale">{p.pause}</Link> : null}<button type="button" className="plaque prune" disabled={pending} onClick={leave}>{voyeur ? p.stopWatch : p.yesLeave}</button><span className="self-center sm:hidden"><SonsReglage /></span></div>
        </dialog>
      ) : null}
    </main>
  );
}

/** Six phrases toutes prêtes, à la place d'une messagerie. */
function Phrases({ v, send, busy }: { v: MatchView; send: (k: number) => void; busy: boolean }) {
  const p = useE().play, sent = v.signals.filter((s) => s.seat === v.me).length;
  return (
    <div>
      {v.signals.length ? <ul className="mb-2 space-y-1" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="pose flex items-center gap-2 text-sm"><Visage look={v.seats[s.seat]!.look} className="w-7" /><span><b>{s.seat === v.me ? p.you : v.seats[s.seat]!.short}</b> « {p.signal[s.key]} »</span></li>)}</ul> : null}
      <details className="signaux"><summary className="lien">{p.signals}</summary><div className="mt-1 flex flex-wrap gap-1.5">{p.signal.map((x, k) => <button key={x} type="button" disabled={busy || sent >= 2} onClick={() => send(k)} className="jeton petit">{x}</button>)}</div></details>
    </div>
  );
}
