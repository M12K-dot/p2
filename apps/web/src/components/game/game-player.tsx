"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { SCENES, markOf, type SceneKind, type VisualEvent, type VisualState } from "@p2/game";
import { ARCADE_PREFIX } from "@p2/pedagogy/client";
import type { Verdict } from "@p2/pedagogy";
import { abandonGameAction, startGameFormAction, submitRoundAction } from "@/app/actions/games";
import type { GameView } from "@/server/games/service";
import type { RewardSummary } from "@/server/gamification/service";
import { Alert, Badge } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
import { CorrectionView } from "@/components/learning/correction";
import { MathText } from "@/components/learning/math-text";
import { QuestionFields, QuestionText, allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import { useT } from "@/i18n/client";
import { GameStage } from "./game-stage";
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
type Outcome = { verdict: Verdict; solution: string[]; damage: number; lifeLost: boolean; rewards: RewardSummary };

/** Les jeux de classe se choisissent dans l'arène ; ceux d'un chapitre, sur la page du chapitre. */
const backOf = (chapterSlug: string) => (chapterSlug.startsWith(ARCADE_PREFIX) ? "/eleve/jeux" : `/eleve/chapitre/${chapterSlug}/jeux`);

export function GamePlayer({ initial }: { initial: GameView }) {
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
      setOutcome({ verdict: r.verdict, solution: r.solution, damage: r.damage, lifeLost: r.lifeLost, rewards: r.rewards });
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
  const back = backOf(view.game.chapterSlug), arcade = back === "/eleve/jeux";

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={back} className="text-sm font-semibold text-ndop-600 hover:underline">{arcade ? t.backArena : t.backChapter}</Link>
          <h1 className="text-3xl font-extrabold">{view.game.name}</h1>
          <p className="max-w-2xl text-encre-2">{view.game.pitch}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="ndop">{t.level(view.baseDifficulty)}</Badge>
          <Badge tone="gris">{t.noTimer}</Badge>
        </div>
      </header>

      <GameStage state={visual} event={event} />

      {view.difficultyReason ? <p className="text-sm text-encre-3">{view.difficultyReason}</p> : null}

      <div ref={panel} className="scroll-mt-24">
        {round && (!finished || outcome) ? (
          <div className="rounded-[var(--radius-card)] border border-trait bg-white p-5 shadow-[var(--shadow-relief)]">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone="soleil">{t.round(round.index + 1, view.boss ? null : view.totalRounds)}</Badge>
              <span className="font-semibold">{round.label}</span>
              {round.extra ? <Badge tone="laterite">{t.extraRound}</Badge> : null}
            </div>
            <QuestionText q={round} />

            <form className="mt-5 space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
              <QuestionFields key={round.index} q={round} values={values} onChange={setValues} disabled={locked} />
              {missing ? <Alert tone="attention">{tp.fillAll}</Alert> : null}
              {unreadable ? <Alert tone="attention" title={tp.unreadableTitle}>{unreadable} {t.unreadable}</Alert> : null}
              {error ? (
                <Alert tone="erreur">
                  {error.msg}{" "}
                  {error.reload ? <button type="button" className="font-semibold underline" onClick={() => router.refresh()}>{tp.reload}</button> : null}
                </Alert>
              ) : null}
              {outcome ? null : (
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" disabled={pending} aria-busy={pending}>{pending ? t.judging : view.boss ? t.strike : t.submit}</Button>
                  {hints < round.hints.length ? (
                    <Button type="button" variant="discret" onClick={() => setHints((h) => h + 1)}>
                      {hints === 0 ? tp.hint : tp.moreHint} {tp.hintsLeft(round.hints.length - hints)}
                    </Button>
                  ) : null}
                </div>
              )}
            </form>

            {hints > 0 ? (
              <ol className="mt-4 space-y-2" aria-label={tp.hints}>
                {round.hints.slice(0, hints).map((h, i) => (
                  <li key={i} className="rounded-2xl border-2 border-dashed border-soleil-300 bg-soleil-100/50 px-4 py-2.5 text-[0.95rem]">
                    <span className="font-semibold text-soleil-700">{tp.hintN(i + 1)}</span><MathText>{h}</MathText>
                  </li>
                ))}
                <li className="text-xs text-encre-3">{t.hintNote}</li>
              </ol>
            ) : null}
          </div>
        ) : null}

        {outcome ? (
          <div className="mt-4 space-y-4" aria-live="polite">
            <CorrectionView verdict={outcome.verdict} solution={outcome.solution} partLabels={partLabels} />
            <p className="font-semibold">
              {outcome.lifeLost ? t.lifeLost : view.boss ? t.bossHit(view.boss.name, outcome.damage) : t.roundWon}
              {view.boss ? t.bossLeft(view.boss.hp, view.boss.maxHp) : ""}
            </p>
            {finished ? null : <Button type="button" onClick={next}>{t.nextRound}</Button>}
            <RewardsSummary rewards={outcome.rewards} />
          </div>
        ) : null}
      </div>

      {finished ? <Debrief view={view} back={back} /> : (
        <form action={abandonGameAction} className="pt-2">
          <input type="hidden" name="sessionId" value={view.sessionId} />
          <input type="hidden" name="chapter" value={view.game.chapterSlug} />
          <button className="text-sm font-semibold text-encre-3 underline hover:text-piment-700">{t.quit}</button>
        </form>
      )}
    </div>
  );
}

function Debrief({ view, back }: { view: GameView; back: string }) {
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
            <input type="hidden" name="chapter" value={view.game.chapterSlug} />
            <input type="hidden" name="level" value={level} />
            <button className={buttonClass(won ? "soleil" : "primaire")}>{level > view.baseDifficulty ? t.nextLevel(level) : t.replay}</button>
          </form>
        )}
        <Link href={back} className={buttonClass("contour")}>{t.backToGames}</Link>
        {view.game.scene === "boss" && back === "/eleve/jeux" ? null : <Link href={`/eleve/chapitre/${view.game.chapterSlug}`} className={buttonClass("contour")}>{t.reviewLessons}</Link>}
      </div>
    </section>
  );
}
