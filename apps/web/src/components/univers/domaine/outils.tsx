"use client";
import type { ReactNode } from "react";
import type { Signe } from "@p2/game/src/domaine/decor";
import { C } from "@p2/game/src/domaine/iso";
import { pictogramme } from "@p2/game/src/domaine/vignettes";
import { Art } from "./art";

export type Draft = Record<string, unknown> | null;
/** Une pastille de couleur, avec son signe : la couleur ne parle jamais seule. */
export const pastille = (teinte: string, k?: Signe) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="${teinte}"/>${k ? pictogramme(k, C.encre, C.papier).replace("<svg ", '<svg x="18" y="18" ').replace(/width="100" height="100"/, 'width="64" height="64"') : ""}</svg>`;
export type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icon?: Signe; art?: string };
const Img = ({ icon, art, className }: { icon?: Signe; art?: string; className: string }) => (icon || art ? <Art svg={art ?? pictogramme(icon!)} className={className} /> : null);

export function Keys({ list, set, label, wide }: { list: Opt[]; set: (d: Draft) => void; label?: string; wide?: boolean }) {
  return (
    <div>{label ? <p className="mb-2 font-bold">{label}</p> : null}
      <div role="group" aria-label={label} className={wide ? "grid gap-2.5" : "grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2.5"}>
        {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className="d-touche"><Img icon={o.icon} art={o.art} className="w-8 shrink-0" /><span className="min-w-0">{o.label}{o.note ? <span className="block text-xs leading-tight font-normal">{o.note}</span> : null}</span></button>)}
      </div></div>
  );
}
/** Ce que l'on s'apprête à faire : le geste, la leçon demandée, et ce que ça change. */
export const Detail = ({ icon, art, title, sub, children }: { icon?: Signe; art?: string; title: string; sub?: string; children?: ReactNode }) => (
  <div key={title} className="d-feuille d-monte flex min-h-[5.4rem] items-center gap-3.5 px-4 py-3 pr-8"><Img icon={icon} art={art} className="w-14 shrink-0" /><div className="min-w-0"><p className="d-titre text-2xl">{title}</p>{sub ? <p className="leading-snug font-bold text-[var(--bleu)]">{sub}</p> : null}{children ? <div className="text-sm leading-snug">{children}</div> : null}</div></div>
);
/** Une ligne sur sa situation : le rôle, le lieu. */
export const KeyArt = ({ icon, art }: { icon?: Signe; art?: string }) => <Img icon={icon} art={art} className="w-8 shrink-0" />;
export const Note = ({ icon, children }: { icon?: Signe; children: ReactNode }) => <p className="flex items-center gap-2.5 leading-snug font-bold"><Img icon={icon} className="w-8 shrink-0" /><span>{children}</span></p>;
export const Jauge = ({ part, tint, label }: { part: number; tint?: string; label: string }) => <div><p className="text-sm font-bold">{label}</p><span aria-hidden className="mt-1 block h-3 overflow-hidden rounded-full bg-[#ecd2be]"><span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(0, Math.min(1, part)) * 100}%`, background: tint ?? C.menthe }} /></span></div>;
