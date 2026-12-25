"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { SCENES, markOf, type SceneKind, type VisualEvent, type VisualState } from "@p2/game";
import { ARCADE_PREFIX, isExtraChapter } from "@p2/pedagogy/client";
import type { Verdict } from "@p2/pedagogy";
import { abandonGameAction, startGameFormAction, submitRoundAction } from "@/app/actions/games";
import type { GameView } from "@/server/games/service";
import type { RewardSummary } from "@/server/gamification/service";
import { Alert, Badge } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/icons";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import type { Review } from "@/server/learning/review";
import { useT } from "@/i18n/client";
import { placePath } from "@/lib/game-places";
import { GameStage } from "./game-stage";
import { Hud } from "./hud";
import { RewardsSummary } from "./rewards-summary";

const isScene = (s: string): s is SceneKind => (SCENES as readonly string[]).includes(s);

export function toVisual(v: GameView): VisualState {
  return {
    scene: v.boss ? "boss" : isScene(v.game.scene) ? v.game.scene : "portes",
    title: v.game.name,
    roundIndex: v.roundIndex,
    totalRounds: v.totalRounds,
    lives: v.lives,
    maxLives: v.maxLives,
    marks: v.results.map((r) => markOf(r.score, r.lifeLost)),
    boss: v.boss,
    status: v.status,
    lang: v.game.lang,
  };
}

type Round = NonNullable<GameView["round"]>;
type Outcome = { verdict: Verdict; solution: string[]; review: Review; damage: number; lifeLost: boolean; rewards: RewardSummary };

/** `place` : la page d'où l'élève est parti (sa leçon, un type de révision). Il y revient, à la hauteur de ce jeu. */
export function GamePlayer({ initial, place }: { initial: GameView; place: string }) {
  const router = useRouter();
  const all = useT(), t = all.games, tp = all.player;
  const [view, setView] = useState(initial);
  // la manche affichée reste celle qui vient d'être corrigée tant que l'élève n'a pas cliqué « Continuer »
  const [round, setRound] = useState<Round | null>(initial.round);
  const [values, setValues] = useState(() => initialValues(initial.round));
  const [hints, setHints] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [unreadable, setUnreadable] = useState<string | null>(null);
  const [error, setError] = useState<{ msg: string; reload?: boolean } | null>(null);
  const [missing, setMissing] = useState(false);
  const [event, setEvent] = useState<{ id: number; e: VisualEvent } | null>(null);
  const [pending, start] = useTransition();
  const panel = useRef<HTMLDivElement>(null);
  const after = useRef<HTMLDivElement>(null);
  // La correction arrive sous les yeux : sur les propositions d'un QCM ou sur le plateau, là où l'élève a répondu, sinon sur le bloc de correction.
  useEffect(() => {
    if (!outcome) return;
    const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const here = outcome.review.board ? panel.current?.querySelector("[data-jeu]")?.closest("fieldset") : outcome.review.options ? panel.current : after.current;
    here?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: outcome.review.board ? "center" : "start" });
  }, [outcome]);
  const visual = useMemo(() => toVisual(view), [view]);

  const finished = view.status !== "IN_PROGRESS";

  const submit = () => {
    if (!round) return;
    if (!allFilled(round, values)) { setMissing(true); return; }
    setMissing(false); setUnreadable(null); setError(null);
    start(async () => {
      let r: Awaited<ReturnType<typeof submitRoundAction>>;
      try {
        r = await submitRoundAction({ sessionId: view.sessionId, roundIndex: round.index, answer: answerOf(round, values), hintsUsed: hints });
      } catch { setError({ msg: tp.networkError }); return; } // réseau coupé : la réponse reste à l'écran, on peut renvoyer
      if (!r.ok) { setError({ msg: r.error, reload: r.reload }); return; }
      if ("unreadable" in r) { setUnreadable(r.unreadable); return; }
      setOutcome({ verdict: r.verdict, solution: r.solution, review: r.review, damage: r.damage, lifeLost: r.lifeLost, rewards: r.rewards });
      setView(r.view);
      const id = Date.now();
      setEvent({ id, e: { kind: "round", mark: markOf(r.verdict.score, r.lifeLost), damage: r.damage, lifeLost: r.lifeLost } });
      if (r.view.status !== "IN_PROGRESS") setTimeout(() => setEvent({ id: id + 1, e: { kind: "end", won: r.view.status === "WON" } }), 50);
    });
  };

  const next = () => {
    setRound(view.round); setValues(initialValues(view.round)); setHints(0); setOutcome(null); setUnreadable(null); setError(null); setMissing(false);
    panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const partLabels = round?.parts ? Object.fromEntries(round.parts.map((p) => [p.id, p.label])) : undefined;
  const locked = pending || outcome !== null;
  const back = placePath(place, { game: view.game.code }), lesson = back.startsWith("/eleve/chapitre/");

  const tone = !outcome ? "libre" : outcome.verdict.correct ? "juste" : outcome.verdict.score > 0 ? "presque" : "faux";
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="flex items-start gap-3">
        <Link href={back} aria-label={lesson ? t.backLesson : t.backToGames} className="grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-trait bg-white text-ndop-700 hover:border-ndop-400"><Icon name="retour" /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl leading-tight font-extrabold sm:text-2xl">{view.game.name}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm font-semibold text-encre-3"><span>{t.level(view.baseDifficulty)}</span><span aria-hidden>·</span><span>{t.noTimer}</span></p>
        </div>
      </header>

      <div className="overflow-hidden rounded-[var(--radius-card)] border border-trait shadow-[var(--shadow-relief)]">
        <GameStage state={visual} event={event} />
        <Hud view={view} />
      </div>

      {view.results.length === 0 && !outcome ? <p className="text-encre-2">{view.game.pitch}{view.difficultyReason ? <span className="block text-sm text-encre-3">{view.difficultyReason}</span> : null}</p> : null}

      <div ref={panel} className="scroll-mt-20 space-y-4">
        {round && (!finished || outcome) ? (
          <div className="rounded-[var(--radius-card)] border border-trait bg-white p-4 shadow-[var(--shadow-relief)] sm:p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone="soleil">{t.round(round.index + 1, view.boss ? null : view.totalRounds)}</Badge>
              {/^\S+( \S+)? \d+$/.test(round.label) ? null : <span className="text-sm font-semibold text-encre-3">{round.label}</span>}
              {round.extra ? <Badge tone="laterite">{t.extraRound}</Badge> : null}
            </div>
            <QuestionText q={round} />

            <form id="manche" className="mt-5 space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
              <QuestionFields key={round.index} q={round} values={values} onChange={setValues} disabled={locked} reviewed={reviewedOf(outcome?.verdict, outcome?.review)} />
              {missing && !allFilled(round, values) ? <Alert tone="attention">{tp.fillAll}</Alert> : null}
              {unreadable ? <Alert tone="attention" title={tp.unreadableTitle}>{unreadable} {t.unreadable}</Alert> : null}
              {error ? (
                <Alert tone="erreur">
                  {error.msg}{" "}
                  {error.reload ? <button type="button" className="font-semibold underline" onClick={() => router.refresh()}>{tp.reload}</button> : null}
                </Alert>
              ) : null}
            </form>
            <HintList hints={round.hints} shown={hints} note={t.hintNote} />
          </div>
        ) : null}

        {outcome ? (
          <div ref={after} className="scroll-mt-20 space-y-4" aria-live="polite">
            <CorrectionView cards={round?.layout === "pairs" || round?.layout === "memory"} verdict={outcome.verdict} solution={outcome.solution} review={outcome.review} partLabels={partLabels} />
            {view.boss ? <p className="font-semibold">{outcome.lifeLost ? t.lifeLost : t.bossHit(view.boss.name, outcome.damage)}{t.bossLeft(view.boss.hp, view.boss.maxHp)}</p> : null}
            <RewardsSummary rewards={outcome.rewards} />
          </div>
        ) : null}

        {finished && !outcome ? null : (
          <ActionBar tone={tone} tabs={false}>
            {outcome ? (
              <>
                <span className="flex min-w-0 flex-1 items-center gap-2 leading-tight">
                  <Mark correct={outcome.verdict.correct} score={outcome.verdict.score} size={32} />
                  <span><span className="block font-display font-bold">{outcome.verdict.correct ? all.correction.right : outcome.verdict.score > 0 ? all.correction.partialShort : all.correction.wrong}</span><span className="block text-sm text-encre-2">{outcome.lifeLost ? t.lifeLost : outcome.rewards.xp ? `+${outcome.rewards.xp} XP` : t.roundWon}</span></span>
                </span>
                {finished
                  ? <Button type="button" data-suite onClick={() => document.getElementById("bilan")?.scrollIntoView({ behavior: "smooth", block: "center" })}>{t.seeSummary}</Button>
                  : <Button type="button" data-suite onClick={next}>{t.nextRound}</Button>}
              </>
            ) : (
              <>
                <Button type="submit" form="manche" disabled={pending} aria-busy={pending} className="whitespace-nowrap max-sm:flex-1">{pending ? t.judging : view.boss ? t.strike : t.submit}</Button>
                <HintButton used={hints} total={round?.hints.length ?? 0} onClick={() => setHints((h) => h + 1)} disabled={pending} />
              </>
            )}
          </ActionBar>
        )}
      </div>

      {finished ? <Debrief view={view} back={back} place={place} label={lesson ? t.backLesson : t.backToGames} /> : (
        <form action={abandonGameAction} className="pt-2 text-center">
          <input type="hidden" name="sessionId" value={view.sessionId} />
          <input type="hidden" name="chapter" value={place} /><input type="hidden" name="code" value={view.game.code} />
          <button className="text-sm font-semibold text-encre-3 underline hover:text-piment-700">{t.quit}</button>
        </form>
      )}
    </div>
  );
}

function Debrief({ view, back, place, label }: { view: GameView; back: string; place: string; label: string }) {
  const t = useT().games;
  const d = view.debrief;
  const won = view.status === "WON";
  const level = won && view.baseDifficulty < view.maxStars ? view.baseDifficulty + 1 : view.baseDifficulty;
  return (
    <section aria-labelledby="bilan" className={won ? "motif-ndop rounded-[var(--radius-card)] p-6 text-white" : "rounded-[var(--radius-card)] border-2 border-laterite-100 bg-laterite-50 p-6"}>
      <p className={won ? "text-xs font-semibold uppercase tracking-[0.16em] text-soleil-300" : "text-xs font-semibold uppercase tracking-[0.16em] text-laterite-700"}>{t.summary}</p>
      <h2 id="bilan" className="mt-1 text-2xl font-bold">
        {view.status === "ABANDONED" ? t.abandoned : won ? (view.boss ? t.bossWon(view.boss.name) : t.won) : t.lost}
      </h2>
      {d ? (
        <>
          <p className={won ? "mt-2 text-white/85" : "mt-2 text-encre-2"}>{t.score(d.succeeded, d.rounds, Math.round(d.accuracy * 100))}</p>
          {d.errorList.length ? (
            <div className="mt-3">
              <p className="font-semibold">{t.toReview}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">{d.errorList.map((e) => <li key={e.label}>{e.label}{e.count > 1 ? t.times(e.count) : ""}</li>)}</ul>
            </div>
          ) : <p className="mt-2">{t.noError}</p>}
        </>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-3">
        {view.status === "ABANDONED" ? null : (
          <form action={startGameFormAction}>
            <input type="hidden" name="code" value={view.game.code} />
            <input type="hidden" name="chapter" value={place} />
            <input type="hidden" name="level" value={level} />
            <button className={buttonClass(won ? "soleil" : "primaire")}>{level > view.baseDifficulty ? t.nextLevel(level) : t.replay}</button>
          </form>
        )}
        <Link href={back} className={buttonClass(won ? "contour-nuit" : "contour")}>{label}</Link>
        <Link href="/eleve/memo" className={buttonClass(won ? "contour-nuit" : "contour")}><Icon name="memo" size={19} />{t.openMemo}</Link>
        {(view.game.scene === "boss" && view.game.chapterSlug.startsWith(ARCADE_PREFIX)) || isExtraChapter(view.game.chapterSlug) ? null : <Link href={`/eleve/chapitre/${view.game.chapterSlug}`} className={buttonClass(won ? "contour-nuit" : "contour")}>{t.reviewLessons}</Link>}
      </div>
    </section>
  );
}
