"use client";

import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Board, wantOf, type LabProps } from "./parts";

/** Un texte dont on touche les bons mots : verbes conjugués, mots mal écrits, idées principales. */
export function ToucheBoard({ board: b, value, onChange, disabled, review }: LabProps<"touche">) {
  const want = wantOf(review), tb = useT().answer.board, t = useT().answer.labo, total = b.lines.flat().length;
  const on = value.length === total ? value : "0".repeat(total), k = [...on].filter((c) => c === "1").length;
  const from = b.lines.map((_, i) => b.lines.slice(0, i).flat().length);
  return (
    <Board help={t.toucheHelp} disabled={disabled} name="mots" review={review}>
      <div className="space-y-1.5 rounded-2xl border-2 border-ndop-200 bg-white px-2 py-3 text-[1.05rem] text-encre sm:px-3">
        {b.lines.map((words, l) => (
          <p key={l} className="flex flex-wrap items-center">
            {words.map((w, j) => {
              const i = from[l]! + j, hit = on[i] === "1", right = want ? want[i] === "1" : hit;
              return (
                <button key={i} type="button" disabled={disabled} aria-pressed={hit} {...(want && want[i] !== on[i] ? { "data-bonne": true } : {})}
                  aria-label={review && right ? `${w}, ${tb.right}` : w} onClick={() => onChange(on.slice(0, i) + (hit ? "0" : "1") + on.slice(i + 1))}
                  className={cn("min-h-11 rounded-lg px-[0.3rem] text-left leading-snug underline-offset-4",
                    review ? (right ? (hit ? "bg-kola-500 font-bold text-white" : "bg-kola-50 font-bold text-kola-700 ring-2 ring-inset ring-kola-500") : hit ? "bg-laterite-50 font-bold text-laterite-700 line-through decoration-2" : "")
                      : hit ? "bg-soleil-400 font-bold" : "enabled:hover:bg-ndop-50")}>
                  {w}
                </button>
              );
            })}
          </p>
        ))}
      </div>
      {review ? null : <p aria-live="polite" className="text-sm font-semibold text-encre-2">{t.toFind(b.count, k)}</p>}
    </Board>
  );
}
