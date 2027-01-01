"use client";
import { useState } from "react";
import { assez, places, trousDe, type Jeu } from "@p2/game/src/cent-cartes/geste";
import { exposants } from "@p2/game/src/cent-cartes/mesure";
import { ActionBar } from "@/components/learning/action-bar";
import { Mark } from "@/components/learning/correction";
import { MathText } from "@/components/learning/math-text";
import { cn } from "@/lib/cn";
import type { CartesTexte } from "@/i18n/cent-cartes";
import { useAmbiance } from "./ambiance";
import type { Partie } from "./partie";
import { useVoix } from "./voix";

/** La phrase qui dit quoi faire, et la lecture du moment en grand. */
function consigne(d: Jeu, p: Partie, g: CartesTexte): { dit: string; lecture?: string; ctx?: string | null; rang?: string } {
  const t = g.defi, n = d.lectures.length, k = Math.min(p.rep.v.length, n - 1);
  switch (d.forme) {
    case "relier": return { dit: d.ask ?? t.relier, ...(d.ask ? { ctx: t.relier } : {}), ...(p.rep.tenu !== null ? { lecture: t.tete(exposants(d.table[p.rep.tenu]!)) } : {}) };
    case "cueillir": return { dit: t.cueille(d.n), ctx: t.piege };
    case "ordre": return { dit: d.ask ?? t.range, ctx: d.ask ? t.range : null };
    case "trous": return { dit: d.ask ?? t.trous, ctx: d.ask ? t.trous : null };
    case "signal": return { dit: t.signal, lecture: exposants(d.lectures[0]!.lu), ctx: d.ask, rang: t.carte(Math.min(p.rep.v.length + 1, d.table.length), d.table.length) };
    default: {
      if (!d.lectures[0]?.lu) return { dit: n > 1 ? t.envolees : t.envolee };
      if (p.rep.v.length >= n && n > 1) return { dit: t.tout };
      return { dit: t.touche, lecture: exposants(d.lectures[k]!.lu), ctx: d.lectures[k]!.ctx, ...(n > 1 ? { rang: t.lecture(k + 1, n) } : {}) };
    }
  }
}

/** Collée sous l'en-tête : ce qu'on cherche reste visible pendant que les cartes défilent. */
export function Consigne({ p }: { p: Partie }) {
  const { g, issue: o } = p, t = g.defi, d = o ? o.jeu : p.defi, a = useAmbiance(), [texte, setTexte] = useState(""), j = d?.phase === "jeu" ? d : null, parle = !!j?.voix && !o;
  const voix = useVoix(parle ? j!.lectures : null, p.pas, { muet: a.muet, anglais: p.lang === "en", baisse: a.baisse }); if (!d) return null;
  const e = d.effet ? t.effets[d.effet] : undefined, cadre = "sticky top-14 z-20 border-b-[3px] border-[var(--noir)] px-4 py-2.5 sm:px-6";
  if (d.phase === "regard") return (
    <div className={cn(cadre, "bg-[var(--jaune)]")} role="status"><p className="text-xl leading-tight font-bold">{t.regarde}</p><p className="leading-snug">{e ? `${e[0]}${g.colon}${e[1]} ` : ""}{t.tiens}</p>
      <span aria-hidden className="mt-2 block h-2.5 rounded-full bg-[#1c142033]"><span key={p.pas} className="ecoule block h-full rounded-full bg-[var(--brique)]" style={{ animationDuration: `${Math.max(300, d.ms)}ms` }} /></span></div>
  );
  const montre = texte === p.pas || !voix.dispo || a.muet, c = consigne(d, p, g), echo = d.effet === "echo";
  return (
    <div className={cn(cadre, "bg-[var(--ivoire)]")} aria-live="polite">
      {o ? <p className="text-lg font-bold">{o.verdict.correct ? g.jeu.ok : o.verdict.score > 0 ? g.jeu.moitie : g.jeu.ko}</p> : null}
      {e && !echo ? <p className="mb-1 leading-snug"><b className="mr-2 inline-block rounded-full bg-[var(--brique)] px-3 py-0.5 text-white">{e[0]}</b>{e[1]}</p> : null}
      {parle ? (
        <div><p className="leading-snug font-bold">{echo && d.lectures.length > 1 ? t.envers(d.lectures.length) : t.ecoute(d.lectures.length)}</p>
          {montre ? <div>{!voix.dispo ? <p className="text-sm">{t.sansVoix}</p> : null}<ol className="mt-1 flex flex-wrap gap-x-5 gap-y-1">{d.lectures.map((x, i) => <li key={i} className="text-xl leading-snug font-bold text-[var(--nuit)]">{d.lectures.length > 1 ? <span className="compte mr-1.5 text-[var(--brique)]">{i + 1}</span> : null}{exposants(x.lu)}{x.ctx ? <span className="ml-2 text-base font-normal text-[var(--noir)]">{exposants(x.ctx)}</span> : null}</li>)}</ol></div> : null}
          <div className="mt-1.5 flex flex-wrap gap-2.5">{voix.dispo ? <button type="button" className="perle claire petite" onClick={voix.lis} aria-pressed={voix.lit}>{t.reecouter}</button> : null}{montre ? null : <button type="button" className="lien-p" onClick={() => setTexte(p.pas)}>{t.texte}</button>}</div></div>
      ) : o ? null : (
        <div><p className="flex items-baseline justify-between gap-3 leading-snug"><span className={cn(c.lecture ? "" : "text-lg font-bold")}><MathText>{exposants(c.dit)}</MathText></span>{c.rang ? <span className="compte shrink-0 text-sm">{c.rang}</span> : null}</p>
          {c.lecture ? <p className="text-[1.350rem] leading-tight font-bold text-[var(--nuit)] [overflow-wrap:anywhere] sm:text-2xl" data-lecture>{c.lecture}</p> : null}{c.ctx ? <p className="mt-0.5 leading-snug">{exposants(c.ctx)}</p> : null}
          {p.cadence !== null ? <span aria-hidden className="mt-2 block h-2.5 rounded-full bg-[#1c142033]"><span key={p.rep.v.length} className="ecoule block h-full rounded-full bg-[var(--brique)]" style={{ animationDuration: `${p.cadence}ms` }} /></span> : null}</div>
      )}
    </div>
  );
}

/** Les mêmes cartes, écrites : au clavier, au lecteur d'écran, ou pour qui préfère une liste. Mêmes gestes que sur la scène. */
export function Liste({ p }: { p: Partie }) {
  const { g, defi: d, rep } = p, t = g.defi; if (!d || p.issue) return null;
  const bouton = (cle: string, nom: string, on: boolean, f: () => void, rang?: number) => <button key={cle} type="button" data-geste={cle} className="choix-p !w-auto !min-h-11 font-bold" aria-pressed={on} onClick={f}>{rang ? <span className="compte">{rang}</span> : null}<span className="[overflow-wrap:anywhere]">{nom}</span></button>;
  if (d.phase === "regard") return <details><summary className="lien-p cursor-pointer">{t.liste}</summary><ul className="flex flex-wrap gap-2 pt-1 pb-2">{d.cartes.map((x, i) => (x ? <li key={i} className="rounded-md border-2 border-[var(--noir)] bg-[var(--ivoire)] px-3 py-2 font-bold">{i + 1}. {exposants(x)}</li> : null))}</ul></details>;
  if (d.forme === "signal") return <p className="sr-only" aria-live="assertive">{exposants(d.table[Math.min(rep.v.length, d.table.length - 1)]!)}</p>;
  const tr = d.forme === "trous" ? trousDe(d) : [], rangee = d.rangee;
  return (
    <details data-liste><summary className="lien-p cursor-pointer">{t.liste}</summary>
      {rangee ? <ol className="space-y-1.5 pt-1 pb-3">{rangee.map((x, i) => { const k = tr.indexOf(i), pris = k >= 0 ? rep.v[k]! : -1; return <li key={i} className="flex items-baseline gap-2"><span className="compte">{i + 1}.</span>{x !== null ? exposants(x) : pris >= 0 ? <button type="button" className="lien-p text-left" onClick={() => p.geste({ tete: k })}>{exposants(d.table[pris]!)}</button> : <em>{t.vide(i + 1)}</em>}</li>; })}</ol> : null}
      {d.reste?.length ? <p className="pt-1 pb-2"><b>{t.resteront}{g.colon}</b>{d.reste.map(exposants).join(", ")}</p> : null}
      <div role="group" aria-label={t.liste} className="flex flex-wrap gap-2 pt-1 pb-3">{d.table.map((x, i) => { const at = rep.v.indexOf(i), relie = d.forme === "relier"; return bouton(`c${i}`, x ? exposants(x) : t.cachee(i + 1), relie ? rep.tenu === i : at >= 0, () => p.geste({ carte: i }), !relie && at >= 0 && places(d) > 1 ? at + 1 : undefined); })}</div>
      {d.forme === "relier" ? <><p className="font-bold">{t.tetes}</p><div role="group" aria-label={t.tetes} className="flex flex-wrap gap-2 pt-1 pb-3">{d.lectures.map((x, k) => bouton(`h${k}`, exposants(x.lu), false, () => p.geste({ tete: k })))}</div><ul className="pb-3">{rep.v.map((k, i) => (k >= 0 ? <li key={i}>{exposants(d.lectures[k]!.lu)} → {exposants(d.table[i]!)}</li> : null))}</ul></> : null}
    </details>
  );
}

/** La correction : chaque lecture avec sa carte, puis un mot de la leçon. */
export function Correction({ p }: { p: Partie }) {
  const { issue: o } = p; if (!o) return null; const signes = (o.jeu.forme === "toucher" || o.jeu.forme === "signal" || o.jeu.forme === "ordre") && o.justes.length === o.solution.length, memo = o.review.memo;
  return (
    <div id="correction" className="scroll-mt-32" aria-live="polite"><ul className="space-y-2">{o.solution.map((x, i) => <li key={i} className={cn("flex gap-3 rounded-md border-l-[6px] bg-[var(--ivoire)] px-3 py-2.5 leading-snug", !signes ? "border-[var(--cobalt)]" : o.justes[i] ? "border-[var(--lagon)]" : "border-[var(--corail)]")}>{signes ? <Mark correct={o.justes[i]!} score={0} size={24} /> : null}<span className="min-w-0 flex-1 [overflow-wrap:anywhere]"><MathText>{exposants(x)}</MathText></span></li>)}</ul>
      {memo && "text" in memo ? <div className="mt-4 rounded-md bg-[#fff3cf] px-4 py-3"><p className="font-bold">{"label" in memo ? memo.label : ""}</p><p className="mt-0.5 leading-snug"><MathText>{memo.text}</MathText></p></div> : null}</div>
  );
}

/** La barre du bas : envoyer, effacer, revoir, puis passer à la suite. */
export function Barre({ p }: { p: Partie }) {
  const { g, issue: o, jeu: d, rep } = p, t = g.defi;
  if (o) return <ActionBar tone={o.verdict.correct ? "juste" : o.verdict.score > 0 ? "presque" : "faux"} tabs={false}><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={o.verdict.correct} score={o.verdict.score} size={32} /><b className="text-lg">{o.verdict.correct ? g.jeu.ok : o.verdict.score > 0 ? g.jeu.moitie : g.jeu.ko}</b></span><button type="button" data-suite className="perle" onClick={p.continuer}>{p.enRetard ? g.jeu.voir : g.jeu.continuer}</button></ActionBar>;
  if (!d) return null;
  if (d.forme === "signal") { const fini = rep.v.length >= d.table.length; return <ActionBar tabs={false}><button type="button" className="perle claire flex-1" disabled={fini || p.envoi} onClick={() => p.geste({ passe: false })}>{t.non}</button><button type="button" data-touche className="perle corail flex-1" disabled={fini || p.envoi} onClick={() => p.geste({ passe: true })}>{t.oui}</button></ActionBar>; }
  const un = p.auto && places(d) === 1, pris = rep.v.some((x) => x >= 0) || rep.tenu !== null; if (un && !d.revoir) return p.envoi ? <ActionBar tabs={false}><p className="min-h-11 content-center font-bold" role="status">{t.envoi}</p></ActionBar> : null;
  return (
    <ActionBar tabs={false}>
      {un ? null : <button type="button" data-envoyer className="perle corail max-sm:flex-1" disabled={p.envoi || !assez(d, rep)} aria-busy={p.envoi} onClick={p.reponds}>{t.valider}</button>}
      {un ? null : <button type="button" className="lien-p disabled:opacity-40" disabled={!pris || p.envoi} onClick={p.efface}>{t.effacer}</button>}
      {d.revoir ? <span className="flex flex-wrap items-center gap-x-3"><button type="button" data-revoir className="lien-p" disabled={p.envoi} onClick={p.revois}>{t.revoir}</button><span className="text-sm">{t.revoirAide}</span></span> : null}
    </ActionBar>
  );
}
