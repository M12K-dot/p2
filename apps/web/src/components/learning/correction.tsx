"use client";
import type { Verdict } from "@p2/pedagogy";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";

type PartResult = Verdict | { status: "unreadable"; message: string };

function Mark({ correct, score }: { correct: boolean; score: number }) {
  const partial = !correct && score > 0;
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-full font-display text-xl font-bold text-white",
      correct ? "bg-kola-500" : partial ? "bg-soleil-500" : "bg-laterite-500")}>
      {correct ? "✓" : partial ? "½" : "✗"}
    </span>
  );
}


/** Correction détaillée : réponse lue, réponse attendue, explication de l'erreur, méthode, étapes. */
export function CorrectionView({ verdict, solution, compact = false, partLabels }: { verdict: Verdict; solution: string[]; compact?: boolean; partLabels?: Record<string, string> }) {
  const t = useT().correction;
  return (
    <div className={cn("space-y-4 rounded-[var(--radius-card)] border-2 p-5",
      verdict.correct ? "border-kola-100 bg-kola-50" : verdict.score > 0 ? "border-soleil-300 bg-soleil-100/60" : "border-laterite-100 bg-laterite-50")}>
      <div className="flex items-start gap-3">
        <Mark correct={verdict.correct} score={verdict.score} />
        <div className="min-w-0">
          <p className="font-display text-xl font-bold">{verdict.correct ? t.right : verdict.score > 0 ? t.partial : t.wrong}</p>
          <p className="mt-0.5 text-encre-2">{verdict.feedback}</p>
        </div>
      </div>

      {verdict.parts ? (
        <ol className="space-y-2">
          {Object.entries(verdict.parts as Record<string, PartResult>).map(([id, p]) => (
            <li key={id} className="rounded-2xl bg-white/80 px-4 py-3">
              <p className="text-sm font-semibold text-encre-3">{partLabels?.[id] ?? id}</p>
              {p.status === "unreadable" ? <p className="text-laterite-700">{p.message}</p> : (
                <div className="mt-1 flex items-start gap-2">
                  <span className={cn("font-bold", p.correct ? "text-kola-600" : p.score > 0 ? "text-soleil-700" : "text-laterite-600")}>{p.correct ? "✓" : p.score > 0 ? "½" : "✗"}</span>
                  <div className="min-w-0 space-y-0.5">
                    <p>{t.yourAnswer} <span className="font-mono font-semibold">{p.given}</span> · {t.expected} <span className="font-mono font-semibold">{p.expected}</span></p>
                    {!p.correct ? <p className="text-sm text-encre-2">{p.feedback}</p> : null}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <dl className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-2xl bg-white/80 px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-encre-3">{t.readAs}</dt>
            <dd className="mt-1 font-mono text-lg font-semibold">{verdict.given}</dd>
          </div>
          <div className="rounded-2xl bg-white/80 px-4 py-3">
            <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-encre-3">{t.expectedAnswer}</dt>
            <dd className="mt-1 font-mono text-lg font-semibold">{verdict.expected}</dd>
          </div>
        </dl>
      )}

      {verdict.method ? (
        <div className="rounded-2xl border-l-4 border-ndop-500 bg-white/80 px-4 py-3">
          <p className="text-sm font-semibold text-ndop-700">{t.method}</p>
          <p className="mt-0.5">{verdict.method}</p>
        </div>
      ) : null}

      {solution.length ? (
        <details open={!compact && !verdict.correct} className="group rounded-2xl bg-white/80 px-4 py-3">
          <summary className="cursor-pointer font-semibold text-ndop-700">{t.steps}</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 font-mono text-[0.95rem] leading-relaxed">
            {solution.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </details>
      ) : null}
    </div>
  );
}
