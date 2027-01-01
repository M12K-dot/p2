"use client";
import type { ReactNode } from "react";
import type { Objet as ObjetKey } from "@p2/game/src/age-de-l-etincelle/objets";
import { Art, Objet } from "./art";

export type Draft = Record<string, unknown> | null;
/** Ce que chaque panneau reçoit tout prêt : le nom court d'une matière, la leçon en entier, l'invite du début. */
export type Tools = { brief: (code: string) => string; sub: (x: { subject: string; topic: string }) => string; tap: ReactNode };
export type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icon?: ObjetKey; /** Un dessin à soi, quand aucun objet de l'univers ne convient. */ art?: string };
export function Keys({ list, set, label }: { list: Opt[]; set: (d: Draft) => void; label?: string }) {
  return (
    <div>{label ? <p className="mb-1.5 text-sm font-bold text-encre-2">{label}</p> : null}
      <div role="group" aria-label={label} className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
        {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className="e-touche">{o.icon ? <Objet k={o.icon} className="w-9 shrink-0" /> : o.art ? <Art svg={o.art} className="w-9 shrink-0" /> : null}<span className="min-w-0">{o.label}{o.note ? <span className="block text-xs leading-tight font-normal">{o.note}</span> : null}</span></button>)}
      </div></div>
  );
}
/** Ce que l'on s'apprête à faire : le geste, la leçon demandée, et ce que ça change. */
export const Detail = ({ icon, art, title, sub, children }: { icon?: ObjetKey; art?: string; title: string; sub?: string; children?: ReactNode }) => (
  <div key={title} className="e-dalle e-leve flex min-h-[5.2rem] items-center gap-3 px-4 py-2.5">{icon ? <Objet k={icon} className="w-14 shrink-0" /> : art ? <Art svg={art} className="w-14 shrink-0" /> : null}<div className="min-w-0"><p className="e-titre text-xl">{title}</p>{sub ? <p className="leading-snug font-bold text-[var(--cobalt)]">{sub}</p> : null}{children ? <p className="text-sm leading-snug">{children}</p> : null}</div></div>
);
