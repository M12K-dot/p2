"use client";
import { cn } from "@/lib/cn";
import { Art } from "./art";

/** Les briques du panneau d'ordre, communes aux quinze modes. */
export type Draft = Record<string, unknown> | null;
export type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icon?: string };
export function Chips({ list, set, label }: { list: Opt[]; set: (d: Draft) => void; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className={cn("inline-flex min-h-11 items-center gap-2 border-2 px-3 py-1 text-left leading-tight font-bold", o.on ? "border-[var(--rouge)] bg-[var(--rouge)] text-[#fff8e8]" : "border-encre bg-white", o.off && "opacity-40")}>{o.icon ? <Art svg={o.icon} className="w-6" /> : null}<span>{o.label}{o.note ? <span className="block text-xs font-normal">{o.note}</span> : null}</span></button>)}
    </div>
  );
}
export const Detail = ({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) => <div key={title} className="monte min-h-[4.6rem] border-l-8 border-[var(--rouge)] pl-3"><p className="affiche text-2xl">{title}</p>{sub ? <p className="font-bold">{sub}</p> : null}{children ? <p className="text-sm leading-snug">{children}</p> : null}</div>;
