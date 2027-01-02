import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Choix } from "./choix";

export type Carte = { cle: string; titre: ReactNode; note?: ReactNode; /** À droite : ce que ça rapporte. */ droite?: ReactNode; on: boolean; choix: Choix; off?: boolean; marque?: ReactNode; /** L'encre du bord. */ bord?: string };
/** Des cartes à jouer : un choix par carte. */
export function Cartes({ liste, set, nom, cols }: { liste: Carte[]; set: (c: Choix) => void; nom: string; cols?: 2 | 3 | "3s" }) {
  return (
    <div role="group" aria-label={nom} className={cn("grid gap-2", cols === "3s" ? "grid-cols-3" : cols === 3 ? "sm:grid-cols-3" : cols === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")}>
      {liste.map((o) => <button key={o.cle} type="button" className={cn("carte-h", cols === "3s" && "!items-start !px-2 max-sm:flex-col max-sm:!gap-0.5")} style={o.bord ? ({ "--bord": o.bord } as React.CSSProperties) : undefined} disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choix)}>{o.marque}<span className="min-w-0 flex-1"><span className="block leading-tight font-bold break-words hyphens-auto">{o.titre}</span>{o.note ? <span className="mt-0.5 block text-[0.86rem] leading-snug">{o.note}</span> : null}</span>{o.droite !== undefined ? <span className="score shrink-0 text-2xl">{o.droite}</span> : null}</button>)}
    </div>
  );
}
export const Question = ({ children }: { children: ReactNode }) => <h2 className="text-[1.6rem]">{children}</h2>;
export const Aide = ({ children }: { children: ReactNode }) => <p className="text-[0.95rem] leading-snug">{children}</p>;
/** Ce que mon choix donnerait, dit au fur et à mesure. */
export const Annonce = ({ children }: { children: ReactNode }) => <p className="border-l-[6px] border-[var(--magenta)] bg-[var(--citron)] px-3 py-2 leading-snug font-bold" aria-live="polite">{children}</p>;
/** Un petit choix entre quelques valeurs, sur une seule ligne. */
export function Rang({ nom, valeurs, set, val }: { nom: string; valeurs: { v: number | string; t: ReactNode; off?: boolean }[]; val: number | string | undefined; set: (v: number | string) => void }) {
  return <div role="group" aria-label={nom} className="rang-h">{valeurs.map((x) => <button key={x.v} type="button" disabled={x.off} aria-pressed={x.v === val} onClick={() => set(x.v)}>{x.t}</button>)}</div>;
}
