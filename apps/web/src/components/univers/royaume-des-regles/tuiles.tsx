"use client";
import { royaume } from "@p2/pedagogy/client";
import { useLocale } from "@/i18n/client";
import { useR } from "@/i18n/royaume-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Art } from "./art";
import type { Draft } from "./choix";

/** `touche` : ce que ce choix ajoute au choix en cours, comme si la scène l'avait rendu. */
export type Opt = { key: string; label: React.ReactNode; note?: React.ReactNode; on: boolean; touche: unknown; off?: boolean; icone?: string; dit?: string };
export type Panneau = { v: MatchView; d: Draft; /** Ajoute au choix en cours. */ touche: (c: unknown) => void; /** Faux : on relit, sans choisir. */ can: boolean };
/** Les pièces à prendre : elles s'enfoncent dans le plateau quand on les choisit. */
export function Tuiles({ list, touche, label, cols = "grid-cols-2", serre }: { list: Opt[]; touche: (c: unknown) => void; label?: string; cols?: string; serre?: boolean }) {
  return <div role="group" aria-label={label} className={cn("grid gap-x-2 gap-y-1.5", cols)}>{list.map((o) => <button key={o.key} type="button" className={cn("r-bois r-tuile", serre && "!justify-center !px-1.5 text-center")} disabled={o.off} aria-pressed={o.on} aria-label={o.dit} onClick={() => touche(o.touche)}>{o.icone ? <Art svg={o.icone} className="w-9 shrink-0" /> : null}<span className="min-w-0">{o.label}{o.note ? <small>{o.note}</small> : null}</span></button>)}</div>;
}
export const H = ({ children }: { children: React.ReactNode }) => <h2 className="text-lg">{children}</h2>;
export const Note = ({ children }: { children: React.ReactNode }) => <p className="text-[0.95rem] leading-snug text-encre-2">{children}</p>;
/** Une phrase importante, sur une planche de couleur. */
export const Plaque = ({ children, face = "var(--violet)", cote = "#2f0f61", dessus = "var(--ivoire)" }: { children: React.ReactNode; face?: string; cote?: string; dessus?: string }) => <div className="r-bois mb-2 px-4 py-2.5 leading-snug" style={{ "--face": face, "--cote": cote, "--dessus": dessus } as React.CSSProperties}>{children}</div>;
export const Replie = ({ titre, children, open }: { titre: string; children: React.ReactNode; open?: boolean }) => <details open={open}><summary className="r-lien cursor-pointer">{titre}</summary><div className="space-y-1.5 pb-1">{children}</div></details>;

/** Le nom d'un sujet : court pour une pièce, entier pour une phrase. */
export function useSujets(v: MatchView) {
  const lang = useLocale(), court = (c: string) => shortSubject(c, v.subjects[c] ?? c, lang);
  return { court, nom: (c: string) => v.subjects[c] ?? c, opts: (list: readonly royaume.Sujet[], d: Draft, o: { off?: (k: number) => boolean; note?: (k: number) => string | undefined } = {}): Opt[] => list.map((s, k) => ({ key: `t${k}`, label: court(s.subject), note: [s.topic, o.note?.(k)].filter(Boolean).join(". "), on: d?.t === k, touche: { t: k }, off: o.off?.(k) })) };
}
/** Un sujet, puis une question simple ou dure : le même geste dans trois jeux. */
export function SujetEtNiveau({ v, d, touche, sujets, simple, dure, note }: { v: MatchView; d: Draft; touche: (c: unknown) => void; sujets: readonly royaume.Sujet[]; simple?: string; dure?: string; note?: (k: number) => string | undefined }) {
  const a = useR().act, s = useSujets(v);
  return <><H>{a.subject}</H><Tuiles label={a.subject} touche={touche} cols="sm:grid-cols-3" list={s.opts(sujets, d, { note })} />
    <H>{a.level}</H><Tuiles label={a.level} touche={touche} list={[{ key: "simple", label: a.soft, note: simple, on: d?.dur !== true, touche: { dur: false } }, { key: "dure", label: a.hard, note: dure, on: d?.dur === true, touche: { dur: true } }]} /></>;
}
/** Où en sont les autres, une ligne chacun. */
export function Joueurs({ v, dit }: { v: MatchView; dit: (i: number) => string }) { const r = useR(); return <Replie titre={r.end.table}><ul className="space-y-1">{v.seats.map((s) => <li key={s.i} className="flex gap-3"><b className="min-w-0 flex-1 truncate">{s.me ? r.play.you : s.short}</b><span>{dit(s.i)}</span></li>)}</ul></Replie>; }
