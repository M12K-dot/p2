"use client";
import { Icon } from "@/components/icons";
import { useT } from "@/i18n/client";
import { MathText } from "./math-text";

/** Indices demandés, du plus discret au plus précis. */
export function HintList({ hints, shown, note }: { hints: string[]; shown: number; note: string }) {
  const t = useT().player;
  if (!shown) return null;
  return (
    <div className="mt-4 space-y-2">
      <ol className="space-y-2" aria-label={t.hints} aria-live="polite">
        {hints.slice(0, shown).map((h, i) => (
          <li key={i} className="flex gap-3 rounded-2xl border-2 border-dashed border-soleil-400 bg-soleil-100/60 px-3 py-2.5 leading-snug">
            <span className="mt-0.5 text-soleil-700"><Icon name="ampoule" size={20} /></span>
            <span className="min-w-0"><span className="font-semibold text-soleil-700">{t.hintN(i + 1)}</span><MathText>{h}</MathText></span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-encre-3">{note}</p>
    </div>
  );
}

export function HintButton({ used, total, onClick, disabled }: { used: number; total: number; onClick: () => void; disabled?: boolean }) {
  const t = useT().player;
  if (used >= total) return null;
  return (
    <button type="button" onClick={onClick} disabled={disabled} data-indice className="inline-flex min-h-11 items-center gap-2 rounded-2xl px-3 font-semibold text-ndop-700 hover:bg-ndop-50 disabled:opacity-60">
      <span className="text-soleil-700"><Icon name="ampoule" size={20} /></span>{used === 0 ? t.hint : t.moreHint}<span className="text-sm text-encre-3"><span className="max-sm:sr-only">{t.hintsLeft(total - used)}</span><span aria-hidden className="sm:hidden">({total - used})</span></span>
    </button>
  );
}
