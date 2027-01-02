"use client";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { ExamText } from "@/components/epreuve/exam-text";
import { useT } from "@/i18n/client";
import type { Doubt } from "@/lib/lire-epreuve";

export type Doubtful = Doubt & { id: number };

/** Passages dont la lecture n'est pas sûre : l'image de la ligne, et le texte lu à corriger juste dessous. */
export function DoubtfulLines({ lines, onChange, onDone }: { lines: Doubtful[]; onChange: (id: number, from: string, to: string) => void; onDone: (id: number) => void }) {
  const t = useT().epreuve.add.doubt;
  if (!lines.length) return null;
  return (
    <section aria-label={t.title(lines.length)} className="space-y-3 rounded-xl border-2 border-soleil-500 p-3 sm:p-4" data-douteux={lines.length}>
      <div><h3 className="text-lg font-bold">{t.title(lines.length)}</h3><p className="text-sm text-encre-2">{t.text}</p></div>
      <ul className="max-h-[60vh] space-y-3 overflow-y-auto">{lines.map((l) => <Line key={l.id} line={l} onChange={onChange} onDone={onDone} />)}</ul>
    </section>
  );
}

function Line({ line, onChange, onDone }: { line: Doubtful; onChange: (id: number, from: string, to: string) => void; onDone: (id: number) => void }) {
  const t = useT().epreuve.add.doubt, id = useId(), [value, setValue] = useState(line.line);
  return (
    <li className="space-y-2 rounded-lg border border-trait bg-white p-3">
      {/* image découpée sur l'appareil : rien à optimiser */}
      <div className="overflow-x-auto rounded border border-trait">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={line.picture} alt={t.picture} className="h-auto max-w-none min-w-full max-sm:w-[42rem]" />
      </div>
      <label htmlFor={id} className="block text-sm font-semibold text-encre-2">{t.read}</label>
      <textarea id={id} value={value} rows={value.length > 60 ? 3 : 2} spellCheck={false} data-ligne-douteuse onChange={(e) => { const v = e.target.value.replace(/\n/g, " "); onChange(line.id, value, v); setValue(v); }} className="w-full rounded-lg border-2 border-encre-3/80 bg-white px-3 py-2 text-base focus:border-ndop-500 focus:outline-none" />
      <div className="flex flex-wrap items-center justify-between gap-2"><ExamText className="min-w-0 flex-1">{value}</ExamText><Button type="button" variant="contour" onClick={() => onDone(line.id)}>{t.done}</Button></div>
    </li>
  );
}
