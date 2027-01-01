import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Choix } from "./choix";

export type Coupon = { cle: string; titre: string; note?: string; /** À droite : ce que ça rapporte ou coûte. */ droite?: ReactNode; on: boolean; choix: Choix; off?: boolean; marque?: ReactNode };
/** Des coupons à détacher : un choix par ligne, ou par case. */
export function Coupons({ liste, set, nom, cols }: { liste: Coupon[]; set: (c: Choix) => void; nom: string; cols?: 2 | 3 }) {
  return (
    <div role="group" aria-label={nom} className={cn("grid gap-2", cols === 3 ? "grid-cols-3" : cols === 2 ? "sm:grid-cols-2" : "")}>
      {liste.map((o) => <button key={o.cle} type="button" className="coupon" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choix)}>{o.marque}<span className="min-w-0 flex-1"><span className="block font-bold">{o.titre}</span>{o.note ? <span className="mt-0.5 block text-[0.86rem] leading-snug opacity-85">{o.note}</span> : null}</span>{o.droite !== undefined ? <span className="chiffre shrink-0 text-lg">{o.droite}</span> : null}</button>)}
    </div>
  );
}
export const Question = ({ children }: { children: ReactNode }) => <h2 className="text-2xl">{children}</h2>;
export const Aide = ({ children }: { children: ReactNode }) => <p className="text-[0.95rem] leading-snug">{children}</p>;
export const Bilan = ({ children }: { children: ReactNode }) => <p className="border-l-4 border-[#f2b327] bg-[#fdefc4] px-3 py-2 leading-snug font-bold" aria-live="polite">{children}</p>;
/** Un petit choix entre quelques valeurs, sur une seule réglette. */
export function Reglette({ nom, valeurs, set, val }: { nom: string; valeurs: { v: number | string; t: ReactNode; off?: boolean }[]; val: number | string | undefined; set: (v: number | string) => void }) {
  return <div role="group" aria-label={nom} className="segments">{valeurs.map((x) => <button key={x.v} type="button" disabled={x.off} aria-pressed={x.v === val} onClick={() => set(x.v)} className={cn("min-h-12 flex-1 px-2 text-center leading-tight font-bold disabled:opacity-35", x.v === val ? "bg-[var(--encre)] text-[var(--or)]" : "")}>{x.t}</button>)}</div>;
}
