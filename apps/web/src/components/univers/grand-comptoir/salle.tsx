"use client";
import { useEffect, useState } from "react";
import { rosace } from "@p2/game/src/grand-comptoir/encre";
import { banniere } from "@p2/game/src/grand-comptoir/vignettes";
import { Countdown } from "@/components/arena/countdown";
import { useG } from "@/i18n/comptoir-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { Sons, useAmbiance } from "./ambiance";
import { Effigie, Gravure, Titre } from "./art";

/** Sur la bannière tant que personne n'est entré : une partie de classe ouvre vide. */
const GUICHETIER = { hair: 1, hairColor: 0, skin: 2, outfit: 0, eyes: 1, mark: 0 };
/** Avant l'ouverture : la bannière du mode, les joueurs en médaillons, et le code à donner. */
export function Salle({ v, occupe, lance, quitte, fin }: { v: MatchView; occupe: boolean; lance: () => void; quitte: () => void; fin: () => void }) {
  const g = useG(), l = g.salle, [copie, setCopie] = useState(false), moi = v.seats.find((s) => s.me) ?? v.seats[0];
  return (
    <section aria-live="polite">
      <div className="flex items-center justify-between pt-2"><p className="font-bold">{l.titre}</p><Sons /></div>
      <div className="feuillet mt-1 p-2.5"><Gravure svg={banniere(v.mode, moi?.look ?? GUICHETIER)} plein className="imprime h-40 sm:h-72" /></div>
      <h1 className="mt-5 text-[clamp(1.9rem,7.500vw,3.6rem)]"><Titre>{v.modeName}</Titre></h1>
      <p className="mt-2">{l.present(v.seats.length)}. {g.prep.places}</p>
      {v.code || v.until ? <div className="filets mt-5 flex flex-wrap items-end gap-x-10 gap-y-3 border-b-[5px] border-double border-[var(--encre)] py-3">
        {v.code ? <p><span className="block font-bold">{l.code}</span><span className="chiffre text-5xl tracking-[0.14em] select-all" data-code>{v.code}</span></p> : null}
        {v.code ? <button type="button" className="lien-c" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopie(true), () => {}); }}>{copie ? l.copie : l.copier}</button> : null}
        {v.until ? <p className="ml-auto text-right"><span className="block font-bold">{l.dans}</span><span className="chiffre text-5xl"><Countdown until={v.until} now={v.now} onEnd={fin} /></span></p> : null}
      </div> : null}
      <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-x-3 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(6.500rem,1fr))]">{v.seats.map((s, k) => <li key={s.i} className="arrive text-center" style={{ animationDelay: `${Math.min(k, 12) * 60}ms` }}><Effigie look={s.look} moi={s.me} /><span className="mt-1.5 block truncate text-sm font-bold">{s.me ? l.toi : s.short}</span></li>)}</ul>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        {v.host && !v.until ? <button type="button" className="tampon rouge !min-h-14 !text-xl" onClick={lance} disabled={occupe}>{l.partir}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.prof : l.attend}</p>}
        {v.me === null ? null : <button type="button" className="lien-c" onClick={quitte}>{l.quitter}</button>}
      </div>
    </section>
  );
}

const ROSACE = `<svg viewBox="-100 -100 200 200" xmlns="http://www.w3.org/2000/svg">${rosace(0, 0, 98, { n: 14, petales: 24, c: "#f2b327", trou: 0.52, w: 0.8 })}</svg>`;
/** Le rideau du comptoir : une rosace se grave, le compte tombe, les guichets ouvrent. Un toucher passe. */
export function Ouverture({ v, fini }: { v: MatchView; fini: () => void }) {
  const g = useG(), a = useAmbiance(), [i, setI] = useState(0), dernier = g.compte.length - 1;
  useEffect(() => { if (i > dernier) { fini(); return; } a.play(i === dernier ? "cloche" : "compte"); const t = setTimeout(() => setI(i + 1), i === 0 ? 1100 : 600); return () => clearTimeout(t); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const gens = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 8);
  return (
    <div className="compte fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[var(--encre)] text-[var(--clair)]" onClick={fini}>
      <Gravure svg={ROSACE} className="tourne absolute w-[min(150vw,64rem)]" />
      <div className="relative w-full px-4 text-center">
        <div className="mx-auto flex w-fit max-w-4xl justify-center bg-[var(--encre)] px-3 py-1.5 text-[clamp(1.5rem,6vw,3rem)]"><Titre clair className="justify-center">{v.modeName}</Titre></div>
        <p key={i} className={cn("frappe romain mx-auto my-5 grid h-28 place-items-center text-7xl sm:h-40 sm:text-9xl", i === dernier ? "text-[var(--or)]" : "")} aria-live="assertive">{i ? g.compte[Math.min(i, dernier)] : <span className="text-4xl sm:text-6xl">{g.compte[0]}</span>}</p>
        <ul className="flex justify-center">{gens.map((x) => <li key={x.i} className="-mx-1 w-12 sm:w-20"><Effigie look={x.look} moi={x.me} /></li>)}</ul>
      </div>
    </div>
  );
}
