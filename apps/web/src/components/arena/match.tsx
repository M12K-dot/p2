"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { Verdict } from "@p2/pedagogy";
import { chooseLastAction, arenaViewAction, enterArenaAction, startAssaultAction, startNowAction, strikeAction } from "@/app/actions/tournoi";
import { Icon } from "@/components/icons";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import { Alert, Badge } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { showCorrection } from "@/lib/show-correction";
import type { ArenaView, AssaultView, FighterView } from "@/server/arena/service";
import type { RewardSummary } from "@/server/gamification/service";
import type { Review } from "@/server/learning/review";
import { Countdown } from "./countdown";
import { Portrait } from "./portrait";
import { Scene, type Token } from "./scene";

type Outcome = { verdict: Verdict; solution: string[]; review: Review; power: number; rewards: RewardSummary };
type Question = NonNullable<AssaultView["question"]>;
/** Assauts terminés dans une vue. */
const closed = (v: ArenaView) => (v.status === "FINISHED" ? v.rounds : Math.max(0, v.round - 1));
/** Qui était debout pendant l'assaut `r`. */
const during = (v: ArenaView, r: number) => v.fighters.filter((f) => f.out === null || f.out >= r);
const byPower = (r: number) => (a: FighterView, b: FighterView) => (b.rounds[r - 1] ?? 0) - (a.rounds[r - 1] ?? 0) || (a.rank ?? 0) - (b.rank ?? 0);

/** Un tournoi en cours. `fmt` : jour et heure du prochain rendez-vous, déjà mis en forme par le serveur. */
export function Match({ initial, when }: { initial: ArenaView; when: string | null }) {
  const all = useT(), t = all.tournoi, tp = all.player;
  const [view, setView] = useState(initial);
  // un assaut fermé se montre d'abord : qui a frappé fort, qui tombe
  const [seen, setSeen] = useState(() => closed(initial));
  const [question, setQuestion] = useState<Question | null>(initial.assault?.question ?? null);
  const [values, setValues] = useState(() => initialValues(initial.assault?.question ?? null));
  const [hints, setHints] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [notice, setNotice] = useState<{ tone: "attention" | "erreur"; title?: string; text: string } | null>(null);
  const [pending, start] = useTransition();
  const panel = useRef<HTMLDivElement>(null), after = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null);

  const load = useCallback((v: ArenaView) => { setView(v); setQuestion(v.assault?.question ?? null); setValues(initialValues(v.assault?.question ?? null)); setHints(0); setOutcome(null); setNotice(null); }, []);
  const run = useCallback((f: () => ReturnType<typeof arenaViewAction>) => start(async () => {
    try { const r = await f(); if (r.ok) load(r.view); else { setNotice({ tone: "erreur", text: r.error }); if (r.reload) { const again = await arenaViewAction(view.id); if (again.ok) load(again.view); } } }
    catch { setNotice({ tone: "erreur", text: tp.networkError }); }
  }), [load, tp.networkError, view.id]);

  const now = closed(view), reveal = now > seen, me = view.me, up = !!me && me.out === null && view.status === "FIGHTING";
  const a = view.assault, waiting = view.status === "ENROLLING" || (view.status === "FIGHTING" && (!up || !!a?.done));

  // En attente : on relit l'arène. Rien ne tourne pendant que l'élève réfléchit.
  useEffect(() => {
    if (!waiting || outcome || reveal) return;
    const every = view.kind === "QUICK" ? 3000 : 60_000;
    const id = setInterval(() => { if (document.visibilityState === "visible") arenaViewAction(view.id).then((r) => { if (r.ok) load(r.view); }).catch(() => {}); }, every);
    return () => clearInterval(id);
  }, [waiting, outcome, reveal, view.kind, view.id, load]);
  useEffect(() => { if (outcome) showCorrection(panel.current, after.current, outcome.review); }, [outcome]);

  const toTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const submit = () => {
    if (!question || !a) return;
    if (!allFilled(question, values)) { setNotice({ tone: "attention", text: tp.fillAll }); return; }
    setNotice(null);
    start(async () => {
      try {
        const r = await strikeAction({ id: view.id, round: a.round, index: question.index, answer: answerOf(question, values), hintsUsed: hints });
        if (!r.ok) { setNotice({ tone: "erreur", text: r.error }); if (r.reload) { const again = await arenaViewAction(view.id); if (again.ok) load(again.view); } return; }
        if ("unreadable" in r) { setNotice({ tone: "attention", title: tp.unreadableTitle, text: r.unreadable }); return; }
        setOutcome(r); setView(r.view); // la question corrigée reste à l'écran jusqu'à « Coup suivant »
      } catch { setNotice({ tone: "erreur", text: tp.networkError }); }
    });
  };
  const next = () => { load(view); toTop(); };

  const alert = notice ? <Alert tone={notice.tone} {...(notice.title ? { title: notice.title } : {})}>{notice.text}</Alert> : null;
  const head = (
    <header ref={top} className="flex scroll-mt-20 items-center gap-3">
      <Link href="/eleve/tournoi" aria-label={t.back} className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-ndop-700 bg-white text-ndop-700 hover:bg-ndop-50"><Icon name="retour" /></Link>
      <div className="min-w-0 flex-1">
        <h1 className="text-xl leading-tight font-extrabold sm:text-2xl">{t.title}, {view.levelName}</h1>
        <p className="text-sm font-semibold text-encre-3">{t.kinds[view.kind]}{view.status === "FIGHTING" ? <> · {t.round(view.round, view.rounds)}</> : null}</p>
      </div>
      {view.until && !reveal ? <p className="shrink-0 text-right text-sm leading-tight text-encre-2">{view.status === "ENROLLING" ? t.startsIn : t.left}<span className="block font-display text-2xl font-extrabold text-encre"><Countdown until={view.until} now={view.now} onEnd={() => { if (!outcome) setTimeout(() => run(() => arenaViewAction(view.id)), 400); }} /></span></p> : null}
    </header>
  );
  const frame = "overflow-hidden rounded-[var(--radius-card)] border border-trait";

  let body;
  if (outcome === null && reveal) body = <Reveal key={seen} view={view} round={seen + 1} onNext={() => { setSeen(seen + 1); toTop(); }} />;
  else if (view.status === "CANCELLED") body = <Alert tone="info">{t.end.cancelled}</Alert>;
  else if (view.status === "ENROLLING") body = (
    <section aria-live="polite" className="space-y-4">
      <div className={frame}><Scene fighters={view.fighters} places={16} label={t.lobby.title} /></div>
      <h2 className="text-2xl font-bold">{t.lobby.title}</h2>
      <p className="text-encre-2">{view.kind === "QUICK" ? t.lobby.students(view.students) : t.weekly.enrolled(view.students)}. {view.kind === "QUICK" ? t.lobby.fills : t.lobby.weekly}</p>
      {view.kind === "QUICK" && me && view.students === 1 ? <Button size="lg" onClick={() => run(() => startNowAction(view.id))} disabled={pending} className="max-sm:w-full">{pending ? t.lobby.soon : t.lobby.now}</Button> : null}
    </section>
  );
  else if (view.status === "FINISHED") body = <Finish view={view} />;
  else if (!up || !a || a.done) {
    const alive = view.fighters.filter((f) => f.out === null), keep = nextKeep(view);
    body = outcome ? null : (
      <section className="space-y-4" aria-live="polite">
        <div className={frame}><Scene fighters={alive} broken={view.round - 1} label={t.standing(view.standing)} /></div>
        {!me || !up ? (
          <>
            {me ? <><h2 className="text-2xl font-bold">{t.end.place(me.rank ?? view.size, view.size)}</h2><p className="text-encre-2">{view.xp ? t.end.xp(view.xp) : t.end.noXp} {t.end.spectate}</p></> : <h2 className="text-2xl font-bold">{t.round(view.round, view.rounds)}</h2>}
            <p className="font-semibold">{t.standing(view.standing)}</p>
          </>
        ) : a?.done ? (
          <><h2 className="text-2xl font-bold">{t.waiting.title}</h2><p className="text-encre-2"><b className="text-encre">{t.powerAria(a.power)}</b>. {view.kind === "QUICK" ? t.waiting.quick : when ? t.waiting.weekly(when) : null}</p></>
        ) : (
          <><h2 className="text-2xl font-bold">{t.round(view.round, view.rounds)}</h2><p className="text-encre-2">{t.standing(view.standing)}. {t.keep(keep)}</p>
            <Button size="lg" onClick={() => { run(() => startAssaultAction(view.id)); }} disabled={pending} className="max-sm:w-full"><Icon name="tournoi" size={22} />{t.attack(view.round, view.rounds)}</Button></>
        )}
      </section>
    );
  }
  if (up && a && !reveal || outcome) {
    // pendant la correction, la vue a peut-être déjà changé d'assaut : la question affichée fait foi
    const total = a?.total ?? 0;
    body = !outcome && a?.done ? body : !outcome && a?.choose ? (
      <section className="space-y-4">
        <Strip view={view} a={a} />
        <h2 className="text-2xl font-bold">{t.choose.title}</h2><p className="text-encre-2">{t.choose.text}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" disabled={pending} onClick={() => run(() => chooseLastAction(view.id, false))} className="rounded-[var(--radius-card)] border-2 border-ndop-700 bg-white p-4 text-left hover:bg-ndop-50 disabled:opacity-60"><span className="block font-display text-xl font-bold text-ndop-700">{t.choose.safe}</span><span className="mt-1 block text-encre-2">{t.choose.safeText}</span></button>
          <button type="button" disabled={pending} onClick={() => run(() => chooseLastAction(view.id, true))} className="tableau rounded-[var(--radius-card)] p-4 text-left hover:bg-tableau-2 disabled:opacity-60"><span className="flex items-center gap-2 font-display text-xl font-bold text-craie-jaune"><Icon name="tournoi" size={24} />{t.choose.ultimate}</span><span className="mt-1 block">{t.choose.ultimateText}</span></button>
        </div>
      </section>
    ) : question ? (
      <section className="space-y-4">
        {a ? <Strip view={view} a={a} /> : null}
        <div ref={panel} className="scroll-mt-20 rounded-[var(--radius-card)] border border-trait bg-white p-4 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2"><Badge tone="soleil">{total && question.index + 1 === total ? t.last : t.blow(question.index + 1, total || question.index + 1)}</Badge>{a?.ultimate && question.index + 1 === total ? <Badge tone="laterite">{t.ultimateTag}</Badge> : null}</div>
          <QuestionText q={question} />
          <form id="coup" className="mt-5 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <QuestionFields key={question.index} q={question} values={values} onChange={setValues} disabled={pending || outcome !== null} reviewed={reviewedOf(outcome?.verdict, outcome?.review)} />
            {alert}
          </form>
          <HintList hints={question.hints} shown={hints} note={all.games.hintNote} />
        </div>
        {outcome ? <div ref={after} className="scroll-mt-20" aria-live="polite"><CorrectionView cards={question.layout === "pairs" || question.layout === "memory"} verdict={outcome.verdict} solution={outcome.solution} review={outcome.review} partLabels={question.parts ? Object.fromEntries(question.parts.map((p) => [p.id, p.label])) : undefined} /></div> : null}
        <ActionBar tone={!outcome ? "libre" : outcome.verdict.correct ? "juste" : outcome.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
          {outcome ? (
            <><span className="flex min-w-0 flex-1 items-center gap-2 leading-tight"><Mark correct={outcome.verdict.correct} score={outcome.verdict.score} size={32} /><span className="font-display font-bold">{outcome.power ? (view.assault?.ultimate && outcome.power > 100 && view.assault.done ? t.ultimateHit(outcome.power) : t.hit(outcome.power)) : t.miss}</span></span>
              <Button type="button" data-suite onClick={next}>{reveal ? t.see : view.assault?.done || !view.assault ? t.wait : t.nextBlow}</Button></>
          ) : (
            <><Button type="submit" form="coup" disabled={pending} aria-busy={pending} className="whitespace-nowrap max-sm:flex-1">{pending ? t.judging : t.strike}</Button><HintButton used={hints} total={question.hints.length} onClick={() => setHints((h) => h + 1)} disabled={pending} /></>
          )}
        </ActionBar>
      </section>
    ) : body;
  }
  return <div className="mx-auto max-w-3xl space-y-4">{head}{question && !a?.done ? null : alert}{body}</div>;
}

/** Combien resteront après l'assaut en cours (même règle que l'arbitre : progression géométrique). */
const nextKeep = (v: ArenaView) => (v.round >= v.rounds ? 1 : Math.max(2, Math.min(v.size, Math.round(v.size ** ((v.rounds - v.round) / v.rounds)))));

/** Bandeau de l'assaut : le combattant et son aura, les coups portés, la puissance. */
function Strip({ view, a }: { view: ArenaView; a: AssaultView }) {
  const t = useT().tournoi, me = view.me!;
  return (
    <div className="tableau flex items-center gap-4 overflow-hidden rounded-[var(--radius-card)] py-2 pr-4 pl-3">
      <Portrait look={me.look} aura={me.aura} className="w-20 shrink-0 sm:w-24" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-lg leading-tight font-bold">{me.name}</p>
        <p className="text-sm text-craie-blanche/85">{t.aura[me.aura]}{me.aura === 0 ? <span className="max-sm:hidden">. {t.auraNote}</span> : null}</p>
        <ol className="mt-2 flex max-w-56 gap-1.5" aria-label={t.blow(Math.min(a.total, a.results.length + 1), a.total)}>
          {Array.from({ length: a.total }, (_, i) => { const r = a.results[i]; return <li key={i} aria-hidden className={cn("h-3 flex-1 rounded-[2px] border-[1.5px]", r ? (r.score >= 1 ? "border-craie-jaune bg-craie-jaune" : r.score > 0 ? "border-craie-jaune bg-craie-jaune/40" : "border-craie-rose bg-craie-rose/50") : "border-craie-blanche/50")} />; })}
        </ol>
      </div>
      <p className="shrink-0 text-right leading-none"><span className="block text-xs text-craie-blanche/85">{t.power}</span><span key={a.power} className="animate-tampon block font-display text-4xl font-extrabold text-craie-jaune tabular-nums">{a.power}</span></p>
    </div>
  );
}

/** Fin d'un assaut : les puissances tombent, puis les perdants. */
function Reveal({ view, round, onNext }: { view: ArenaView; round: number; onNext: () => void }) {
  const t = useT().tournoi, list = during(view, round).sort(byPower(round)), me = view.me;
  const tokens: Token[] = list.map((f) => ({ ...f, falling: f.out === round })), max = Math.max(1, ...list.map((f) => f.rounds[round - 1] ?? 0));
  const inIt = !!me && (me.out === null || me.out >= round), fell = me?.out === round, stay = list.filter((f) => f.out !== round).length;
  // les 8 premiers, plus l'élève s'il est plus loin
  const rows = list.filter((f, i) => i < 8 || f.me);
  return (
    <section className="space-y-4" aria-live="polite">
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-trait"><Scene fighters={tokens} broken={round} shake label={t.result.title(round, view.rounds)} /></div>
      <div>
        <h2 className={cn("text-2xl font-extrabold", inIt && !fell && "text-kola-700", fell && "text-piment-700")}>{inIt ? (fell ? t.result.fall : t.result.stay) : t.result.title(round, view.rounds)}</h2>
        <p className="text-encre-2">{t.result.survivors(stay, list.length)}</p>
      </div>
      <Button size="lg" data-suite onClick={onNext} className="max-sm:w-full">{t.result.next}</Button>
      <ol className="border-t border-trait">
        {rows.map((f) => {
          const p = f.rounds[round - 1] ?? 0, out = f.out === round;
          return (
            <li key={f.id} className={cn("flex items-center gap-3 border-b border-carreau py-1.5 pr-2", f.me && "bg-soleil-100 font-bold", out && !f.me && "text-encre-3")}>
              <Portrait look={f.look} className={cn("w-11 shrink-0", out && "grayscale")} />
              <span className="min-w-0 flex-1"><span className="block truncate leading-tight">{f.name}{f.me ? ` (${t.result.you})` : ""}</span><span className="mt-1 block h-1.5 rounded-[1px] bg-craie-2"><span className={cn("block h-full rounded-[1px]", out ? "bg-piment-500" : "bg-ndop-600")} style={{ width: `${(p / max) * 100}%` }} /></span></span>
              <span className="w-20 shrink-0 text-right leading-tight tabular-nums">{p}{out ? <span className="block text-xs font-semibold text-piment-700">{t.falls}</span> : null}</span>
            </li>
          );
        })}
        {list.length > rows.length ? <li className="py-2 text-sm text-encre-3">{t.others(list.length - rows.length)}</li> : null}
      </ol>
    </section>
  );
}

/** Le tournoi est fini : le dernier debout, la place de l'élève, le classement. */
function Finish({ view }: { view: ArenaView }) {
  const t = useT().tournoi, me = view.me, champ = view.fighters.find((f) => f.rank === 1), won = me?.rank === 1, star = won ? me : champ;
  const rows = view.fighters.filter((f, i) => i < 8 || f.me);
  return (
    <section className="space-y-5">
      <div className="tableau relative overflow-hidden rounded-[var(--radius-card)] px-4 pt-6 pb-5 text-center">
        {star ? <Portrait look={star.look} aura={won ? 3 : 2} className="mx-auto w-44 sm:w-52" /> : null}
        <p className="mt-3 font-display text-2xl leading-tight font-extrabold text-craie-jaune sm:text-3xl">{won ? t.end.champion : champ ? t.end.winner(champ.name) : null}</p>
        {me && !won ? <p className="mt-1 text-lg font-bold">{t.end.place(me.rank ?? view.size, view.size)}</p> : null}
        {me ? <p className="mt-1 text-craie-blanche/90">{view.xp ? t.end.xp(view.xp) : t.end.noXp}</p> : null}
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <form action={enterArenaAction}><input type="hidden" name="kind" value="QUICK" /><button className={buttonClass("soleil", "lg")}><Icon name="tournoi" size={22} />{t.end.again}</button></form>
          <Link href="/eleve/tournoi" className={buttonClass("contour-nuit", "lg")}>{t.back}</Link>
        </div>
      </div>
      <h2 className="text-xl font-bold">{t.end.ranking}</h2>
      <ol className="border-t border-trait">
        {rows.map((f) => (
          <li key={f.id} className={cn("flex items-center gap-3 border-b border-carreau py-1.5 pr-2", f.me && "bg-soleil-100 font-bold")}>
            <span className={cn("w-9 shrink-0 text-center font-display text-xl font-bold tabular-nums", (f.rank ?? 99) <= 3 ? "text-laterite-600" : "text-encre-2")}>{f.rank}</span>
            <Portrait look={f.look} className="w-11 shrink-0" />
            <span className="min-w-0 flex-1 leading-tight"><span className="block truncate">{f.name}{f.me ? ` (${t.result.you})` : ""}</span>{f.out ? <span className="block text-sm font-normal text-encre-3">{t.fallen(f.out)}</span> : null}</span>
            <span className="tabular-nums">{f.power}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
