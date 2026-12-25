"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { Icon } from "@/components/icons";
import type { OptionReview } from "./answer-input";
import { MathText } from "./math-text";

/**
 * Copie d'élève à corriger au stylo rouge : on touche la première ligne fausse,
 * ou le tampon « Tout est juste » (toujours la dernière proposition). C'est un
 * choix ordinaire pour le correcteur ; seul le dessin change.
 */
export function CopyAnswer({ choices, value, onChange, disabled, review }: { choices: { id: string; label: string }[]; value: string; onChange: (v: string) => void; disabled: boolean; review?: OptionReview[] | null }) {
  const t = useT().answer.plus, name = useId(), lines = choices.slice(0, -1), stamp = choices.at(-1)!;
  const right = review?.find((r) => r.correct)?.id ?? null, bug = right && right !== stamp.id ? lines.findIndex((l) => l.id === right) : -1;
  const why = (id: string) => review?.find((r) => r.id === id)?.why ?? null;
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="mb-2 text-sm text-encre-2">{t.copyHelp}</legend>
      <div data-jeu="copie" className="relative overflow-hidden rounded-2xl border-2 border-ndop-200 bg-white shadow-[0_4px_0_0_var(--color-trait)]">
        <span aria-hidden className="absolute inset-y-0 left-11 w-0.5 bg-laterite-300" />
        <ol>
          {lines.map((l, i) => {
            const mine = value === l.id, state = !review ? (mine ? "picked" : "free") : l.id === right ? "bug" : bug >= 0 && i > bug ? "after" : "fine";
            return (
              <li key={l.id} className="border-b border-ndop-100 last:border-b-0">
                <label data-choix={l.id} className={cn("relative flex min-h-13 items-center gap-0 has-focus-visible:outline-3 has-focus-visible:-outline-offset-2 has-focus-visible:outline-soleil-400",
                  !disabled && "cursor-pointer hover:bg-ndop-50", state === "picked" && "bg-laterite-50", state === "bug" && "bg-laterite-50", state === "after" && "opacity-65")}>
                  <input type="radio" name={name} value={l.id} checked={mine} disabled={disabled} onChange={() => onChange(l.id)} className="sr-only" aria-label={`${t.lineN(i + 1)} : ${l.label}`} />
                  <span aria-hidden className={cn("grid w-11 shrink-0 place-items-center text-sm font-bold", state === "fine" ? "text-kola-700" : state === "bug" || state === "picked" ? "text-laterite-700" : "text-encre-3")}>
                    {state === "fine" ? <Icon name="juste" size={16} /> : state === "bug" ? <Icon name="faux" size={15} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1 px-3 py-2.5">
                    <span className={cn("relative inline-block text-[1.100rem] leading-snug font-semibold text-ndop-800", state === "bug" && "text-laterite-700")}>
                      <MathText>{l.label}</MathText>
                      {/* le trait de stylo : tracé d'un geste sous la ligne choisie */}
                      {state === "picked" || state === "bug" ? <svg aria-hidden viewBox="0 0 100 8" preserveAspectRatio="none" className="absolute -bottom-1.5 left-0 h-2 w-full"><path d="M1 4q8-4 16 0t16 0 16 0 16 0 16 0 18-1" fill="none" stroke="var(--color-piment-500)" strokeWidth="2.200" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg> : null}
                    </span>
                    {review && (l.id === right || mine) && why(l.id) ? <span className="mt-1.5 block text-[0.950rem] leading-snug text-encre-2"><MathText>{why(l.id)!}</MathText></span> : null}
                  </span>
                  {review && mine ? <span className="mr-2 shrink-0 rounded-full bg-ndop-700 px-2 py-0.5 text-xs font-bold text-white">{t.yourPen}</span> : null}
                </label>
              </li>
            );
          })}
        </ol>
      </div>
      <label data-choix={stamp.id} className={cn("mx-auto flex min-h-13 w-fit items-center gap-2 rounded-2xl border-3 px-5 font-display text-lg font-extrabold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-soleil-400",
        !disabled && "cursor-pointer active:translate-y-0.5", review ? (right === stamp.id ? "-rotate-2 border-kola-500 bg-kola-50 text-kola-700" : value === stamp.id ? "border-laterite-500 bg-laterite-50 text-laterite-700" : "border-trait text-encre-3") : value === stamp.id ? "-rotate-2 border-kola-500 bg-kola-50 text-kola-700" : "border-dashed border-trait bg-white text-encre-2 hover:border-kola-500")}>
        <input type="radio" name={name} value={stamp.id} checked={value === stamp.id} disabled={disabled} onChange={() => onChange(stamp.id)} className="sr-only" />
        <Icon name="juste" size={20} />{stamp.label}
      </label>
      {review && value === stamp.id && why(stamp.id) ? <p className="text-center text-[0.950rem] text-encre-2"><MathText>{why(stamp.id)!}</MathText></p> : null}
    </fieldset>
  );
}
