"use client";
import { useState } from "react";
import type { Verdict } from "@p2/pedagogy";
import type { Review } from "@/server/learning/review";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { MathText } from "./math-text";
import type { Reviewed } from "./question-fields";

type PartResult = Verdict | { status: "unreadable"; message: string };

/** Un signe par carte ou par case, à afficher sur la réponse elle-même. */
export const reviewedOf = (verdict: Verdict | undefined, review: Review | undefined): Reviewed | undefined => (verdict ? {
  options: review?.options ?? null,
  ...(review?.board ? { board: { correct: verdict.correct, solution: review.board } } : {}),
  ...(review?.lab !== undefined ? { lab: { correct: verdict.correct, solution: review.lab } } : {}),
  ...(review?.point ? { point: { correct: verdict.correct, ...review.point } } : {}),
  ...(verdict.parts ? { marks: Object.fromEntries(Object.entries(verdict.parts as Record<string, PartResult>).map(([id, p]) => [id, p.status !== "unreadable" && p.correct])) } : {}),
} : undefined);

export function Mark({ correct, score, size = 40 }: { correct: boolean; score: number; size?: number }) {
  const partial = !correct && score > 0;
  return (
    <span aria-hidden style={{ width: size, height: size }} className={cn("grid shrink-0 place-items-center rounded-full font-display text-xl font-bold text-white",
      correct ? "bg-kola-500" : partial ? "bg-soleil-500" : "bg-laterite-500")}>
      {correct ? <Icon name="juste" size={size * 0.550} /> : partial ? "½" : <Icon name="faux" size={size * 0.480} />}
    </span>
  );
}

/** La solution se dévoile étape par étape : on cherche la suivante avant de la lire. */
function Steps({ steps, open }: { steps: string[]; open: boolean }) {
  const t = useT().correction;
  const [shown, setShown] = useState(open ? 1 : 0);
  const left = steps.length - shown;
  return (
    <div className="rounded-2xl bg-white px-4 py-3">
      <p className="font-semibold text-ndop-700">{t.steps}</p>
      {shown ? (
        <ol className="mt-2 space-y-2" aria-live="polite">
          {steps.slice(0, shown).map((s, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-ndop-100 font-display text-sm font-bold text-ndop-700">{i + 1}</span>
              <span className="min-w-0 pt-0.5 leading-relaxed"><MathText>{s}</MathText></span>
            </li>
          ))}
        </ol>
      ) : null}
      {left > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" data-etape onClick={() => setShown((n) => n + 1)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border-2 border-ndop-200 bg-ndop-50 px-3 text-sm font-semibold text-ndop-800 hover:border-ndop-400">
            {shown ? t.nextStep(shown + 1, steps.length) : t.showSteps}<Icon name="fleche" size={16} />
          </button>
          {shown && left > 1 ? <button type="button" onClick={() => setShown(steps.length)} className="text-sm font-semibold text-encre-3 underline underline-offset-2 hover:text-ndop-700">{t.allSteps}</button> : null}
          {shown ? <p className="text-sm text-encre-3">{t.guessNext}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Une technique pour retenir, à côté de la correction. */
export function MemoTip({ kind, label, text }: { kind: string; label: string; text: string }) {
  const t = useT().correction;
  return (
    <aside className="flex gap-3 rounded-2xl border-2 border-soleil-400 bg-soleil-100 px-4 py-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-soleil-400 text-encre"><Icon name={kind as IconName} /></span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-soleil-700">{t.memo} · {label}</p>
        <p className="mt-0.5 leading-snug font-semibold"><MathText>{text}</MathText></p>
      </div>
    </aside>
  );
}

/** Une réponse remise en ordre se lit en liste : chaque ligne bien placée est cochée. */
function OrderReview({ given, expected }: { given: string[]; expected: string[] }) {
  const t = useT().correction;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {[{ title: t.yourOrder, list: given, mine: true }, { title: t.rightOrder, list: expected, mine: false }].map((c) => (
        <div key={c.title} className="rounded-2xl bg-white px-4 py-3">
          <p className="text-sm text-encre-3">{c.title}</p>
          <ol className="mt-1.5 space-y-1.5">
            {c.list.map((x, i) => {
              const ok = !c.mine || expected[i] === x;
              return <li key={i} className="flex items-start gap-2 leading-snug font-semibold"><span className={cn("grid size-6 shrink-0 place-items-center rounded-full font-display text-xs font-bold text-white", ok ? "bg-kola-500" : "bg-laterite-500")}>{c.mine ? <><Icon name={ok ? "juste" : "faux"} size={12} /><span className="sr-only">{ok ? t.markRight : t.markWrong}</span></> : i + 1}</span><span className="min-w-0"><MathText>{x}</MathText></span></li>;
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** Correction détaillée : l'erreur expliquée, la réponse attendue, la méthode, les étapes, et de quoi retenir. */
export function CorrectionView({ verdict, solution, review, compact = false, cards = false, partLabels }: { /** Cartes à relier ou à retourner. */ cards?: boolean; verdict: Verdict; solution: string[]; review?: Review; compact?: boolean; partLabels?: Record<string, string> }) {
  const t = useT().correction;
  const parts = verdict.parts ? Object.entries(verdict.parts as Record<string, PartResult>) : null;
  const wrong = parts?.filter(([, p]) => p.status === "unreadable" || !p.correct) ?? [];
  const [mine, theirs] = [String(verdict.given ?? "").split(/\s+→\s+/), String(verdict.expected ?? "").split(/\s+→\s+/)];
  const ordered = !parts && !review?.options && theirs.length > 2 && mine.length === theirs.length;
  // Une carte mal placée a sa vraie place ailleurs sur le plateau : c'est l'explication la plus utile.
  const belongs = (given: string, id: string) => {
    if (!cards) return null;
    const home = parts!.find(([k, q]) => k !== id && q.status !== "unreadable" && q.expected === given);
    return home ? t.belongs(given, partLabels?.[home[0]] ?? home[0]) : null;
  };
  // « Ce n'est pas la bonne réponse » n'apprend rien de plus que la réponse barrée au-dessus.
  const why = (p: Verdict, id: string) => belongs(p.given, id) ?? (p.feedback === t.generic ? null : p.feedback);
  const plain = verdict.given === verdict.expected; // réponse écrite comme attendu : inutile de la montrer deux fois
  const inOptions = !!review?.options; // chaque proposition porte déjà son explication
  return (
    <div className={cn("space-y-4 rounded-[var(--radius-card)] border-2 p-4 sm:p-5",
      verdict.correct ? "border-kola-100 bg-kola-50" : verdict.score > 0 ? "border-soleil-300 bg-soleil-100/60" : "border-laterite-100 bg-laterite-50")}>
      <div className="flex items-start gap-3">
        <Mark correct={verdict.correct} score={verdict.score} />
        <div className="min-w-0">
          <p className="font-display text-xl font-bold">{verdict.correct ? t.right : verdict.score > 0 ? t.partial : t.wrong}</p>
          {inOptions && !verdict.correct ? <p className="mt-0.5 text-encre-2">{t.seeOptions}</p>
            : parts && parts.length > 1 ? (wrong.length ? <p className="mt-0.5 text-encre-2">{t.partsRight(parts.length - wrong.length, parts.length)}</p> : null)
            : verdict.correct && plain ? null : <p className="mt-0.5 text-encre-2"><MathText>{verdict.feedback}</MathText></p>}
        </div>
      </div>

      {parts ? (
        <>
          {wrong.length ? (
            <ol className="space-y-2">
              {wrong.map(([id, p]) => (
                <li key={id} className="rounded-2xl bg-white px-4 py-3">
                  <p className="font-semibold"><MathText>{partLabels?.[id] ?? id}</MathText></p>
                  {p.status === "unreadable" ? <p className="text-laterite-700">{p.message}</p> : (
                    <>
                      <p className="mt-1">{t.yourAnswer} <span className="font-semibold text-laterite-700 line-through decoration-2"><MathText>{p.given}</MathText></span></p>
                      <p>{t.expectedPart} <span className="font-semibold text-kola-700"><MathText>{p.expected}</MathText></span></p>
                      {why(p, id) ? <p className="mt-1 text-sm text-encre-2"><MathText>{why(p, id)!}</MathText></p> : null}
                    </>
                  )}
                </li>
              ))}
            </ol>
          ) : null}
        </>
      ) : inOptions ? null : ordered ? (verdict.correct ? null : <OrderReview given={mine} expected={theirs} />) : verdict.correct && plain ? null : (
        <dl className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-2xl bg-white px-4 py-3">
            <dt className="text-sm text-encre-3">{t.readAs}</dt>
            <dd className={cn("mt-0.5 text-lg font-semibold", !verdict.correct && "text-laterite-700")}><MathText>{verdict.given}</MathText></dd>
          </div>
          <div className="rounded-2xl bg-white px-4 py-3">
            <dt className="text-sm text-encre-3">{t.expectedAnswer}</dt>
            <dd className="mt-0.5 text-lg font-semibold text-kola-700"><MathText>{verdict.expected}</MathText></dd>
          </div>
        </dl>
      )}

      {verdict.method ? (
        <div className="rounded-2xl border-l-4 border-ndop-500 bg-white px-4 py-3">
          <p className="text-sm font-semibold text-ndop-700">{t.method}</p>
          <p className="mt-0.5"><MathText>{verdict.method}</MathText></p>
        </div>
      ) : null}

      {solution.length && !(ordered && solution.join() === theirs.join()) ? <Steps key={solution[0]} steps={solution} open={!compact && !verdict.correct} /> : null}
      {review?.memo ? <MemoTip {...review.memo} /> : null}
    </div>
  );
}
