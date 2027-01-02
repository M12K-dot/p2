"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import { Bloc } from "./accords";
import type { Campagne } from "./fil";
import { motif, personne } from "./modele";

/** Mon profil, mon objectif secret, mes titres, mes chiffres, et chaque point gagné ou perdu. */
export function Moi({ x }: { x: Campagne }) {
  const t = useA(), l = t.loi, c = l.campagne, m = c.moi, v = x.v, me = v.moi, router = useRouter(), [sur, setSur] = useState(false), [ok, setOk] = useState(false), fait = Math.min(me.fait, me.cible);
  return (
    <>
      {v.code ? <Bloc title={m.code}><div className="flex items-center gap-4"><p className="ample text-3xl tracking-[0.12em] select-all">{v.code}</p><button type="button" className="galet creux petit" onClick={() => void navigator.clipboard?.writeText(v.code!).then(() => setOk(true)).catch(() => null)}>{ok ? m.copie : m.copier}</button></div></Bloc> : null}
      <div className="grid gap-4 sm:grid-cols-2"><Bloc title={m.profil}><p className="leading-snug"><b>{l.profils[me.profil]![0]}</b><span className="doux block text-sm">{l.profils[me.profil]![1]}</span></p></Bloc><Bloc title={m.objectif}><p className="leading-snug"><b>{l.objectifs[me.objectif]![0]}</b> <span className={me.atteint ? "text-[var(--citron)]" : "text-[var(--aube)]"}>{me.atteint ? l.ui.done : `${fait}/${me.cible}`}</span><span className="doux block text-sm">{c.objectifs(me.objectif, me.cible)}</span></p></Bloc></div>
      <Bloc title={m.titres}>{me.titres.length ? <ul className="grid gap-2 sm:grid-cols-2">{me.titres.map((k) => <li key={k} className="rounded-3xl bg-[rgb(23_80_78/0.5)] px-4 py-2.5 leading-snug"><b className="text-[var(--citron)]">{c.titresNoms[k]![0]}</b><span className="doux block text-sm">{c.titresNoms[k]![1]}</span></li>)}</ul> : <p className="doux">{m.sansTitre}</p>}</Bloc>
      <Bloc title={m.chiffres}><dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">{Object.entries(m.stats).map(([k, y]) => <div key={k} className="flex justify-between gap-2"><dt className="doux">{y}</dt><dd className="font-semibold tabular-nums">{me.stats[k as keyof typeof me.stats] ?? 0}</dd></div>)}</dl></Bloc>
      <Bloc title={m.journal}>{me.journal.length ? <ol className="divide-y divide-[rgb(143_192_178/0.2)]">{me.journal.map((y, i) => <li key={i} className="flex items-baseline gap-3 py-1.5 text-sm"><span className="w-11 shrink-0 text-[var(--aube)]">{m.jour(y.jour)}</span><span className="min-w-0 flex-1 leading-snug">{motif(y.motif, t)}{y.avec ? <span className="doux"> {m.avec(personne(v, y.avec)?.nom ?? "")}</span> : null}</span><span className={cn("font-semibold tabular-nums", y.motif.startsWith("loi") ? "font-normal text-[var(--aube)]" : y.delta < 0 ? "text-[var(--corail)]" : "text-[var(--citron)]")}>{y.motif.startsWith("loi:") ? m.depense(-y.delta) : y.delta > 0 ? `+${y.delta}` : y.delta}</span><span className="doux w-12 text-right tabular-nums">{y.apres}</span></li>)}</ol> : <p className="doux">{m.vide}</p>}</Bloc>
      <Bloc title={c.regles.titre}><ul className="space-y-1.5 text-sm leading-snug">{c.regles.liste.map((y) => <li key={y} className="flex gap-2.5"><i aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--aube)]" /><span>{y}</span></li>)}</ul></Bloc>
      {v.status === "OUVERTE" ? sur ? <div className="rounded-3xl bg-[rgb(238_143_106/0.16)] px-4 py-3.5"><p className="leading-snug">{m.quitterNote}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" className="galet petit" onClick={() => setSur(false)}>{c.accords.non}</button><button type="button" className="galet creux petit" disabled={x.pending} onClick={() => x.geste({ k: "partir" }, () => router.push("/univers/academie-des-sceaux/barrieres"))}>{m.quitterSur}</button></div></div> : <button type="button" className="lien self-start" onClick={() => setSur(true)}>{m.quitter}</button> : null}
    </>
  );
}
