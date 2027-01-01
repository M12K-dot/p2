"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { histoire } from "@p2/game/src/grand-comptoir/vignettes";
import { useG } from "@/i18n/comptoir-client";
import { useAmbiance } from "./ambiance";
import { Gravure, Titre } from "./art";
import { GENS } from "./gens";

const VU = "p2-comptoir-histoire";
/** L'arrivée au Comptoir, à la première visite : quatre billets imprimés l'un après l'autre, puis le choix du son. */
export function Histoire({ premiere, look }: { premiere: boolean; look: Look }) {
  const g = useG(), a = useAmbiance(), [ouvert, setOuvert] = useState(premiere), [i, setI] = useState(0), boite = useRef<HTMLDivElement>(null), x = g.histoire[i]!, fin = i === g.histoire.length - 1;
  useEffect(() => { try { if (localStorage.getItem(VU)) setOuvert(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (ouvert) boite.current?.focus(); }, [ouvert, i]);
  const ferme = () => { try { localStorage.setItem(VU, "1"); } catch { /* rien à garder */ } setOuvert(false); setI(0); };
  const son = (on: boolean) => { a.set({ effects: on, music: on }); ferme(); };
  return (
    <>
      <button type="button" onClick={() => setOuvert(true)} className="lien-c">{g.hall.histoire}</button>
      {ouvert ? (
        <div ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-label={g.nom} className="fixed inset-0 z-50 grid content-center overflow-y-auto bg-[var(--encre)] p-3 outline-none sm:p-8" onKeyDown={(e) => { if (e.key === "Escape") ferme(); }}>
          <div className="feuillet mx-auto w-full max-w-4xl p-2.5 sm:p-4">
            <Gravure key={i} svg={histoire(i, look, GENS)} plein className="imprime h-[42dvh] sm:h-[52dvh]" />
            <div key={`t${i}`} className="arrive px-3 pt-4 pb-2 sm:px-6" aria-live="polite"><h2 className="text-3xl sm:text-4xl">{i === 0 ? <Titre>{g.nom}</Titre> : x.t}</h2><p className="mt-2 max-w-prose text-lg leading-snug">{x.x}</p>{fin ? <p className="mt-2 font-bold">{g.son.demande}</p> : null}</div>
            <div className="flex flex-wrap items-center gap-3 px-3 pt-2 pb-3 sm:px-6">
              {fin ? <><button type="button" className="tampon rouge" onClick={() => son(true)}>{g.son.avec}</button><button type="button" className="tampon creux" onClick={() => son(false)}>{g.son.sans}</button></> : <><button type="button" className="tampon rouge" onClick={() => { a.play("papier"); setI(i + 1); }}>{g.suite}</button><button type="button" className="lien-c" onClick={ferme}>{g.passer}</button></>}
              <span className="chiffre ml-auto" aria-hidden>{i + 1} / {g.histoire.length}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
