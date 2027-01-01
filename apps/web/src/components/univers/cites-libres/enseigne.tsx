"use client";
import { useState, type ReactNode } from "react";
import type { cites as C } from "@p2/pedagogy/client";
import { MOTIF } from "@p2/game/src/cites-libres/icones";
import { useC } from "@/i18n/cites-client";
import { Blason, Signe, TEINTE } from "./signes";

export type EnseigneDite = { ens: C.Enseigne; spec: number; devise: number; appel: number | null };
/**
 * Composer l'enseigne d'une guilde, uniquement avec les pièces du jeu. Rien ne se tape au clavier. L'aperçu suit
 * les choix ; sans JavaScript, le formulaire part quand même et le serveur revérifie tout.
 */
export function Composer({ action, cite, portee, depart, bouton }: { action: (f: FormData) => Promise<void>; cite?: number; portee: string; depart: EnseigneDite; bouton: string }) {
  const p = useC(), g = p.guilde, [e, setE] = useState(depart.ens), set = (x: Partial<C.Enseigne>) => setE({ ...e, ...x });
  const liste = (name: string, label: string, items: readonly string[], value: number, on?: (n: number) => void) => <label className="block text-sm font-bold">{label}<select name={name} defaultValue={value} onChange={(q) => on?.(Number(q.target.value))} className="carte mt-1 text-base">{items.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label>;
  const choix = (name: "forme" | "motif" | "teinte", label: string, items: readonly string[], dessin: (i: number) => ReactNode) => <fieldset><legend className="text-sm font-bold">{label}</legend><div className="mt-1.5 flex flex-wrap gap-2.5">{items.map((x, i) => <label key={x} className="carte !min-h-12 min-w-12 justify-center !p-1.5" title={x}><input type="radio" name={name} value={i} checked={e[name] === i} onChange={() => set({ [name]: i })} aria-label={x} />{dessin(i)}</label>)}</div></fieldset>;
  return (
    <form action={action} className="grid gap-x-9 gap-y-6 sm:grid-cols-[10rem_1fr]">
      <input type="hidden" name="portee" value={portee} />{cite === undefined ? null : <input type="hidden" name="cite" value={cite} />}
      <div className="self-start text-center sm:sticky sm:top-4" aria-live="polite"><Blason e={e} className="mx-auto w-32" /><p className="titre mt-3 text-xl">{p.mots.guilde(e)}</p></div>
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">{liste("nomA", g.nomA, p.listes[0], e.nom[0], (n) => set({ nom: [n, e.nom[1]] }))}{liste("nomB", g.nomB, p.listes[1], e.nom[1], (n) => set({ nom: [e.nom[0], n] }))}</div>
        {choix("forme", g.forme, g.formes, (i) => <Blason e={{ ...e, forme: i }} className="w-9" />)}
        {choix("motif", g.motif, g.motifs, (i) => <Signe n={MOTIF[i]!} className="w-8" />)}
        {choix("teinte", g.teinte, g.teintes, (i) => <span className="block size-8" style={{ background: TEINTE[i] }} />)}
        <div className="grid gap-4 sm:grid-cols-3">{liste("spec", g.spec, p.mots.specs, depart.spec)}{liste("devise", g.devise, g.devises, depart.devise)}
          <label className="block text-sm font-bold">{g.appel}<select name="appel" defaultValue={depart.appel ?? ""} className="carte mt-1 text-base"><option value="">{g.tous}</option>{p.mots.metiers.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label></div>
        <div><button className="planche">{bouton}</button></div>
      </div>
    </form>
  );
}
