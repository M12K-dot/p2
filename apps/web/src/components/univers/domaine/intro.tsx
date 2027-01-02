"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { histoire, phalene } from "@p2/game/src/domaine/vignettes";
import { useD } from "@/i18n/domaine-client";
import { useAmbiance } from "./ambiance";
import { Art, cover } from "./art";

const SEEN = "p2-domaine-histoire";
/** L'histoire, à la première visite : quatre maquettes, puis le choix du son. On peut la passer et la revoir. */
export function Intro({ first, look }: { first: boolean; look: Look }) {
  const t = useD(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === t.intro.length - 1, p = t.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); }, pick = (on: boolean) => { a.set({ effects: on, music: on }); close(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="d-lien">{t.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.name} className="d-sombre fixed inset-0 z-50 grid grid-rows-[1fr_auto] overflow-y-auto bg-[#2b2358] text-[#fff6ea] outline-none lg:grid-cols-[1.5fr_1fr] lg:grid-rows-1" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <div key={i} className="d-ouvre relative min-h-[14rem] overflow-hidden"><Art svg={cover(histoire(i, look))} className="absolute inset-0 [&>svg]:!h-full" /></div>
          <div className="mx-auto flex w-full max-w-xl flex-col justify-center px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:px-10">
            {i === 0 ? <p className="d-titre mb-3 text-xl text-[#ffc857]">{t.name}</p> : null}
            <h2 className="text-4xl sm:text-5xl">{p.t}</h2>
            <p key={`x${i}`} className="d-monte mt-3 min-h-[6.4rem] text-lg leading-snug" aria-live="polite">{p.x}</p>
            {last ? <p className="mt-1 font-bold">{t.sound.ask}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {last ? <><button type="button" className="d-cle or" onClick={() => pick(true)}>{t.sound.on}</button><button type="button" className="d-cle papier" onClick={() => pick(false)}>{t.sound.off}</button></>
                : <><button type="button" className="d-cle" onClick={() => setI(i + 1)}>{t.next}</button><button type="button" className="d-lien px-2" onClick={close}>{t.skip}</button></>}
              <span className="ml-auto flex" aria-hidden>{t.intro.map((_, k) => <Art key={k} svg={phalene(k <= i, true)} className="w-7" />)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
