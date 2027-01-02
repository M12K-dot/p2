"use client";
import type { atelier } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useA } from "@/i18n/atelier-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import type { Draft } from "./choix";

export type Panneau = { v: MatchView; d: Draft; /** Ajoute au choix. */ met: (part: Draft) => void; /** Faux : on relit, sans choisir. */ can: boolean; sujet: (code: string, notion?: string) => string };
export const H = ({ children, n }: { children: React.ReactNode; /** Numéro du geste, quand il y en a plusieurs. */ n?: number }) => <h2 className="flex items-center gap-2 text-xl">{n ? <span className="numero" aria-hidden>{n}</span> : null}{children}</h2>;
export const Note = ({ children, className }: { children: React.ReactNode; className?: string }) => <p className={cn("text-[0.95rem] leading-snug text-encre-2", className)}>{children}</p>;
export const Tx = ({ children }: { children: string }) => <MathText>{children}</MathText>;
/** La question que partagent ces affirmations, si elles n'en ont qu'une : on l'écrit alors une fois, au-dessus. */
export const commune = (cs: readonly ({ ask: string } | null | undefined)[]): string | null => { const q = [...new Set(cs.flatMap((c) => (c ? [c.ask] : [])))]; return q.length === 1 ? q[0]! : null; };
/** Une affirmation : l'élément, puis ce qu'on en dit. `q` : sa question, quand elle n'est pas déjà écrite plus haut. */
export const Dit = ({ c, q }: { c: Pick<atelier.Carte, "left" | "right">; q?: string | null }) => <span className="leading-snug">{q ? <small className="!mt-0 block text-[0.8rem] font-normal text-encre-2"><Tx>{q}</Tx></small> : null}{c.left ? <><Tx>{c.left}</Tx><span aria-hidden className="mx-1.5 text-[var(--fil)]">➜</span><span className="sr-only"> : </span></> : null}<b><Tx>{c.right}</Tx></b></span>;
export function Case({ on, off, pick, children, className, label }: { on: boolean; off?: boolean; pick: () => void; children: React.ReactNode; className?: string; label?: string }) {
  return <button type="button" className={cn("alveole", className)} aria-pressed={on} aria-label={label} disabled={off} onClick={pick}>{children}</button>;
}
/** Une liste d'options où l'on n'en prend qu'une. */
export function Liste({ label, options, value, pick, can, cols = "", sans }: { label: string; options: readonly string[]; value: number | null; pick: (i: number) => void; can: boolean; cols?: string; /** Options fermées. */ sans?: (i: number) => string | null }) {
  return <div role="group" aria-label={label} className={cn("grid gap-1.5", cols)}>{options.map((x, i) => { const why = sans?.(i) ?? null; return <Case key={i} on={value === i} off={!can || why !== null} pick={() => pick(i)}><span className="min-w-0"><Tx>{x}</Tx>{why ? <small>{why}</small> : null}</span></Case>; })}</div>;
}
export const Theme = ({ sujet, children }: { sujet: string; children?: React.ReactNode }) => { const t = useA(); return <p className="leading-snug"><span className="text-sm text-encre-2">{t.act.theme}{t.colon}</span><b><Tx>{sujet}</Tx></b>{children}</p>; };
