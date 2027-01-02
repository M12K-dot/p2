"use client";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Art } from "./art";

/** Ce que le joueur est en train de choisir. */
export type Draft = Record<string, unknown> | null;
export type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icon?: string; c?: string; tag?: string };
/** Des lignes à toucher, chacune avec son dessin. */
export function Lignes({ list, set, label, two }: { list: Opt[]; set: (d: Draft) => void; label?: string; two?: boolean }) {
  return (
    <div role="group" aria-label={label}>{label ? <p className="doux mb-1.5 text-sm" aria-hidden>{label}</p> : null}
      <div className={cn("grid gap-2", two && "grid-cols-2")}>
        {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className="choix" style={o.c ? ({ "--c": o.c } as React.CSSProperties) : undefined}>
          {o.icon ? <Art svg={o.icon} className="w-10 shrink-0" /> : <i aria-hidden className="anneau" />}<span className="min-w-0 flex-1"><span className="font-semibold">{o.label}</span>{o.note ? <span className="doux block text-[0.82rem]">{o.note}</span> : null}</span>{o.tag ? <span className="shrink-0 text-sm font-semibold text-[var(--aube)]">{o.tag}</span> : null}</button>)}
      </div>
    </div>
  );
}
/** Des galets courts, pour désigner quelqu'un ou une stèle. */
export function Grains({ list, set, label }: { list: Opt[]; set: (d: Draft) => void; label: string }) {
  return <div role="group" aria-label={label}><p className="doux mb-1.5 text-sm" aria-hidden>{label}</p><div className="flex flex-wrap gap-2">{list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className="grain disabled:opacity-40">{o.label}{o.note ? <span className="ml-1.5 text-sm font-normal opacity-80">{o.note}</span> : null}</button>)}</div></div>;
}
export const Detail = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => <div key={title} className="leve min-h-[4.9rem]"><p className="ample text-[1.45rem]">{title}</p>{sub ? <p className="mt-1 text-[0.95rem] leading-snug text-[var(--aube)]">{sub}</p> : null}{children ? <p className="doux mt-0.5 text-[0.95rem] leading-snug">{children}</p> : null}</div>;
export const cadreIcone = (d: string, c: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -22 144 144"><circle cx="50" cy="50" r="68" fill="#061a1d" stroke="${c}" stroke-width="4"/><path d="${d}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
