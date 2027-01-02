"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { histoire } from "@p2/game/src/cent-cartes/vignettes";
import { useC } from "@/i18n/cent-cartes-client";
import { useAmbiance } from "./ambiance";
import { Perlage, Titre } from "./art";
import { GENS } from "./gens";

const VU = "p2-cent-cartes-histoire";
/** L'arrivée à la Case, à la première visite : quatre tentures, puis le choix du son. */
export function Histoire({ premiere, look }: { premiere: boolean; look: Look }) {
  const g = useC(), a = useAmbiance(), [ouvert, setOuvert] = useState(premiere), [i, setI] = useState(0), boite = useRef<HTMLDivElement>(null), x = g.histoire[i]!, fin = i === g.histoire.length - 1;
  useEffect(() => { try { if (localStorage.getItem(VU)) setOuvert(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (ouvert) boite.current?.focus(); }, [ouvert, i]);
  const ferme = () => { try { localStorage.setItem(VU, "1"); } catch { /* rien à garder */ } setOuvert(false); setI(0); };
  const son = (on: boolean) => { a.set({ effects: on, music: on }); ferme(); };
  return (
    <>
      <button type="button" onClick={() => setOuvert(true)} className="lien-p">{g.hall.histoire}</button>
      {ouvert ? (
        <div ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-label={g.nom} className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#1c1420] outline-none" onKeyDown={(e) => { if (e.key === "Escape") ferme(); }}>
          <Perlage key={i} svg={histoire(i, look, GENS)} plein className="arrive min-h-[38dvh] w-full flex-1 sm:min-h-[56dvh]" />
          <div className="bg-[var(--kaolin)] px-5 pt-5 pb-6 sm:px-10">
            <div key={`t${i}`} className="arrive mx-auto max-w-4xl" aria-live="polite"><h2 className="text-3xl sm:text-4xl">{i === 0 ? <Titre>{g.nom}</Titre> : x.t}</h2>{i === 0 ? <p className="mt-3 text-xl font-bold">{x.t}</p> : null}<p className="mt-2 max-w-prose text-lg leading-snug">{x.x}</p>{fin ? <p className="mt-3 font-bold">{g.son.demande}</p> : null}</div>
            <div className="mx-auto mt-4 flex max-w-4xl flex-wrap items-center gap-3">
              {fin ? <><button type="button" className="perle corail" onClick={() => son(true)}>{g.son.avec}</button><button type="button" className="perle claire" onClick={() => son(false)}>{g.son.sans}</button></> : <><button type="button" className="perle" onClick={() => { a.play("carte"); setI(i + 1); }}>{g.suite}</button><button type="button" className="lien-p" onClick={ferme}>{g.passer}</button></>}
              <span aria-hidden className="ml-auto flex gap-1.5">{g.histoire.map((_, k) => <span key={k} className={`size-3.5 rounded-full ${k <= i ? "bg-[#e23b2e]" : "bg-[#dccfb4]"}`} />)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
