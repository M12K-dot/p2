"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { markOf, type SceneKind, type VisualEvent, type VisualState } from "@p2/game";
import type { Verdict } from "@p2/pedagogy";
import { abandonGameAction, submitRoundAction } from "@/app/actions/games";
import type { GameView } from "@/server/games/service";
import type { RewardSummary } from "@/server/gamification/service";
import { Alert, Badge } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";
import { AnswerInput, emptyValue, isFilled, type InputKind, type PartValue } from "@/components/learning/answer-input";
import { CorrectionView } from "@/components/learning/correction";
import { GameStage } from "./game-stage";
import { RewardsSummary } from "./rewards-summary";

const SCENES = new Set<SceneKind>(["portes", "loupe", "paires", "forge", "boss"]);

export function toVisual(v: GameView): VisualState {
  return {
    scene: v.boss ? "boss" : SCENES.has(v.game.scene as SceneKind) ? (v.game.scene as SceneKind) : "portes",
    title: v.game.name,
    roundIndex: v.roundIndex,
    totalRounds: v.totalRounds,
    lives: v.lives,
    maxLives: v.maxLives,
    marks: v.results.map((r) => markOf(r.score, r.lifeLost)),
    boss: v.boss,
    status: v.status,
  };
}

type Round = NonNullable<GameView["round"]>;
const initialValues = (r: Round | null): Record<string, PartValue> =>
  !r ? {} : r.parts ? Object.fromEntries(r.parts.map((p) => [p.id, emptyValue(p.input)])) : { _: emptyValue(r.input) };

type Outcome = { verdict: Verdict; solution: string[]; damage: number; lifeLost: boolean; rewards: RewardSummary; label: string };

export function GamePlayer({ initial }: { initial: GameView }) {
  const router = useRouter();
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
  const filled = round ? (round.parts ? round.parts.every((p) => isFilled(p.input, values[p.id]!)) : isFilled(round.input, values._!)) : false;

  const submit = () => {
    if (!round) return;
    if (!filled) { setMissing(true); return; }
    setMissing(false); setUnreadable(null); setError(null);
    start(async () => {
      const r = await submitRoundAction({ sessionId: view.sessionId, roundIndex: round.index, answer: round.parts ? values : values._, hintsUsed: hints });
      if (!r.ok) { setError({ msg: r.error, reload: r.reload }); return; }
      if ("unreadable" in r) { setUnreadable(r.unreadable); return; }
      setOutcome({ verdict: r.verdict, solution: r.solution, damage: r.damage, lifeLost: r.lifeLost, rewards: r.rewards, label: round.label });
      setView(r.view);
      const id = Date.now();
      setEvent({ id, e: { kind: "round", mark: markOf(r.verdict.score, r.lifeLost), damage: r.damage, lifeLost: r.lifeLost } });
      if (r.view.status !== "IN_PROGRESS") setTimeout(() => setEvent({ id: id + 1, e: { kind: "end", won: r.view.status === "WON" } }), 50);
    });
  };

  const next = () => {
    setRound(view.round); setValues(initialValues(view.round)); setHints(0); setOutcome(null); setUnreadable(null); setError(null);
    panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const partLabels = round?.parts ? Object.fromEntries(round.parts.map((p) => [p.id, p.label])) : undefined;
  const locked = pending || outcome !== null;
  const back = `/eleve/chapitre/${view.game.chapterSlug}/jeux`;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={back} className="text-sm font-semibold text-ndop-600 hover:underline">← Les jeux du chapitre</Link>
          <h1 className="text-3xl font-extrabold">{view.game.name}</h1>
          <p className="max-w-2xl text-encre-2">{view.game.pitch}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="ndop">Niveau {view.baseDifficulty}</Badge>
          <Badge tone="gris">Pas de chrono</Badge>
        </div>
      </header>

      <GameStage state={visual} event={event} />

      {view.difficultyReason ? <p className="text-sm text-encre-3">{view.difficultyReason}</p> : null}

      <div ref={panel} className="scroll-mt-24">
        {round && (!finished || outcome) ? (
          <div className="rounded-[var(--radius-card)] border border-trait bg-white p-5 shadow-[var(--shadow-relief)]">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="soleil">Manche {round.index + 1}{view.boss ? "" : ` sur ${view.totalRounds}`}</Badge>
              <span className="font-semibold">{round.label}</span>
              {round.extra ? <Badge tone="laterite">Manche de rattrapage</Badge> : null}
            </div>
            <p className="mt-3 text-[1.05rem] leading-relaxed">{round.statement}</p>
            <p className="mt-2 font-semibold">{round.question}</p>

            <form className="mt-5 space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
              {round.parts ? round.parts.map((p, i) => (
                <div key={p.id} className="rounded-2xl bg-craie p-4">
                  <AnswerInput kind={p.input as InputKind} label={`${i + 1}. ${p.label}`} value={values[p.id]!} disabled={locked} choices={p.choices}
                    onChange={(v) => setValues((s) => ({ ...s, [p.id]: v }))} />
                </div>
              )) : (
                <AnswerInput kind={round.input as InputKind} label="Ta réponse" value={values._!} disabled={locked} choices={round.choices}
                  onChange={(v) => setValues({ _: v })} />
              )}
              {missing ? <Alert tone="attention">Complète toutes les cases avant de valider.</Alert> : null}
              {unreadable ? <Alert tone="attention" title="Je n'ai pas pu lire ta réponse">{unreadable} La manche n'est pas comptée : corrige l'écriture et valide à nouveau.</Alert> : null}
              {error ? (
                <Alert tone="erreur">
                  {error.msg}{" "}
                  {error.reload ? <button type="button" className="font-semibold underline" onClick={() => router.refresh()}>Recharger</button> : null}
                </Alert>
              ) : null}
              {outcome ? null : (
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" disabled={pending} aria-busy={pending}>{pending ? "Arbitrage…" : view.boss ? "Frapper le Gardien" : "Valider la manche"}</Button>
                  {hints < round.hints.length ? (
                    <Button type="button" variant="discret" onClick={() => setHints((h) => h + 1)}>
                      {hints === 0 ? "Un indice" : "Encore un indice"} ({round.hints.length - hints} restant{round.hints.length - hints > 1 ? "s" : ""})
                    </Button>
                  ) : null}
                </div>
              )}
            </form>

            {hints > 0 ? (
              <ol className="mt-4 space-y-2" aria-label="Indices">
                {round.hints.slice(0, hints).map((h, i) => (
                  <li key={i} className="rounded-2xl border-2 border-dashed border-soleil-300 bg-soleil-100/50 px-4 py-2.5 text-[0.95rem]">
                    <span className="font-semibold text-soleil-700">Indice {i + 1} · </span>{h}
                  </li>
                ))}
                <li className="text-xs text-encre-3">Un indice réduit un peu l'XP de la manche, jamais au point de l'annuler.</li>
              </ol>
            ) : null}
          </div>
        ) : null}

        {outcome ? (
          <div className="mt-4 space-y-4" aria-live="polite">
            <CorrectionView verdict={outcome.verdict} solution={outcome.solution} partLabels={partLabels} />
            <p className="font-semibold">
              {outcome.lifeLost ? "Tu perds une vie." : view.boss ? `Le Gardien perd ${outcome.damage} points de vie.` : "Manche gagnée."}
              {view.boss ? ` Il lui reste ${view.boss.hp} sur ${view.boss.maxHp}.` : ""}
            </p>
            <RewardsSummary rewards={outcome.rewards} />
            {finished ? null : <Button type="button" onClick={next}>Manche suivante</Button>}
          </div>
        ) : null}
      </div>

      {finished ? <Debrief view={view} back={back} /> : (
        <form action={abandonGameAction} className="pt-2">
          <input type="hidden" name="sessionId" value={view.sessionId} />
          <input type="hidden" name="chapter" value={view.game.chapterSlug} />
          <button className="text-sm font-semibold text-encre-3 underline hover:text-piment-700">Abandonner la partie</button>
        </form>
      )}
    </div>
  );
}

function Debrief({ view, back }: { view: GameView; back: string }) {
  const d = view.debrief;
  const won = view.status === "WON";
  return (
    <section aria-labelledby="bilan" className={won ? "motif-ndop rounded-[var(--radius-card)] p-6 text-white" : "rounded-[var(--radius-card)] border-2 border-laterite-100 bg-laterite-50 p-6"}>
      <p className={won ? "text-xs font-semibold uppercase tracking-[0.16em] text-soleil-300" : "text-xs font-semibold uppercase tracking-[0.16em] text-laterite-700"}>Bilan de la partie</p>
      <h2 id="bilan" className="mt-1 text-2xl font-bold">
        {view.status === "ABANDONED" ? "Partie abandonnée" : won ? (view.boss ? "Le Gardien est vaincu !" : "Partie gagnée !") : "Partie perdue, mais pas pour rien"}
      </h2>
      {d ? (
        <>
          <p className={won ? "mt-2 text-white/85" : "mt-2 text-encre-2"}>
            {d.succeeded} manche{d.succeeded > 1 ? "s" : ""} réussie{d.succeeded > 1 ? "s" : ""} sur {d.rounds}, précision moyenne {Math.round(d.accuracy * 100)} %.
          </p>
          {d.errorList.length ? (
            <div className="mt-3">
              <p className="font-semibold">À retravailler</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">{d.errorList.map((e) => <li key={e.label}>{e.label}{e.count > 1 ? ` (${e.count} fois)` : ""}</li>)}</ul>
            </div>
          ) : <p className="mt-2">Aucune erreur type repérée.</p>}
        </>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={back} className={buttonClass(won ? "soleil" : "primaire")}>Retour aux jeux</Link>
        <Link href={`/eleve/chapitre/${view.game.chapterSlug}`} className={buttonClass("contour")}>Revoir les leçons</Link>
      </div>
    </section>
  );
}
