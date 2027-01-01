import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Draft = Record<string, unknown> | null;
export type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; mark?: ReactNode };
/** Des gestes à choisir, en colonnes ou l'un sous l'autre. */
export function Rows({ list, set, label, wide, three }: { list: Opt[]; set: (d: Draft) => void; label?: string; wide?: boolean; three?: boolean }) {
  return (
    <div role="group" aria-label={label} className={cn("grid gap-2", wide ? "grid-cols-1" : three ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]")}>
      {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className={cn("flex min-h-12 items-center gap-2.5 rounded-xl px-3 py-1.5 text-left leading-tight font-bold", o.on ? "bg-encre text-craie-jaune" : "bg-white shadow-[inset_0_0_0_2px_var(--color-trait)]", o.off && "opacity-40")}>{o.mark}<span className="min-w-0">{o.label}{o.note ? <span className={cn("block text-[0.82rem] leading-snug font-normal", o.on ? "text-craie-blanche" : "text-encre-2")}>{o.note}</span> : null}</span></button>)}
    </div>
  );
}
/** Le geste choisi, en grand, et ce qu'il fait. */
export const Detail = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => <div key={title} className="entre min-h-[4.4rem]"><p className="large text-2xl">{title}</p>{sub ? <p className="font-bold text-laterite-600">{sub}</p> : null}{children ? <p className="mt-0.5 text-[0.95rem] leading-snug">{children}</p> : null}</div>;
