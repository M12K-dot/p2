"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { histoireSix } from "@p2/game/src/six-sur-le-terrain/affiches";
import { useSix } from "@/i18n/six-client";
import { cn } from "@/lib/cn";
import { useAmbiance } from "./ambiance";
import { Image } from "./art";

const VU = "p2-hangar-histoire";
/** L'arrivée au Hangar, à la première visite : quatre affiches tirées l'une après l'autre, puis le choix du son. */
export function Histoire({ premiere, look }: { premiere: boolean; look: Look }) {
  const g = useSix(), a = useAmbiance(), [ouvert, setOuvert] = useState(premiere), [i, setI] = useState(0), boite = useRef<HTMLDivElement>(null), x = g.histoire[i]!, fin = i === g.histoire.length - 1;
  useEffect(() => { try { if (localStorage.getItem(VU)) setOuvert(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (ouvert) boite.current?.focus(); }, [ouvert, i]);
  const ferme = () => { try { localStorage.setItem(VU, "1"); } catch { /* rien à garder */ } setOuvert(false); setI(0); };
  const son = (on: boolean) => { a.set({ effects: on, music: on }); ferme(); };
  return (
    <>
      <button type="button" onClick={() => setOuvert(true)} className="lien-h">{g.hangar.histoire}</button>
      {ouvert ? (
        <div ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-label={g.nom} className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[var(--encre)] text-white outline-none" onKeyDown={(e) => { if (e.key === "Escape") ferme(); }}>
          <Image key={i} svg={histoireSix(i, look)} plein className="passage min-h-52 flex-1" />
          <div className="mx-auto w-full max-w-4xl px-5 py-5 sm:py-8">
            <div className="flex gap-2" aria-hidden>{g.histoire.map((_, k) => <span key={k} className={cn("h-2 flex-1 -skew-x-12", k <= i ? "bg-[var(--jaune)]" : "bg-white/25")} />)}</div>
            <div key={i} className="arrive mt-4" aria-live="polite"><h2 className="titre clair text-4xl sm:text-5xl">{x.t}</h2><p className="mt-3 min-h-20 max-w-2xl text-lg leading-snug sm:text-xl">{x.x}</p></div>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {fin ? <><p className="basis-full font-bold">{g.son.demande}</p><button type="button" className="coup fort" onClick={() => son(true)}>{g.son.avec}</button><button type="button" className="coup creux" onClick={() => son(false)}>{g.son.sans}</button></>
                : <><button type="button" className="coup fort" onClick={() => setI(i + 1)}>{g.suite}</button><button type="button" className="lien-h" onClick={ferme}>{g.passer}</button></>}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
