"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { useE } from "@/i18n/etincelle-client";
import { useAmbiance } from "./ambiance";
import { Art, Poutres, Spark, cover } from "./art";
import { introArt } from "./dessins";

const SEEN = "p2-etincelle-histoire";
/** L'histoire, à la première visite : quatre planches gravées, puis le choix du son. On peut la passer et la revoir. */
export function Intro({ first, look }: { first: boolean; look: Look }) {
  const t = useE(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === t.intro.length - 1, p = t.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); }, pick = (on: boolean) => { a.set({ effects: on, music: on }); close(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="e-lien">{t.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.name} className="e-sombre fixed inset-0 z-50 grid grid-rows-[1fr_auto] overflow-y-auto bg-[#20242d] text-[#f1f4ea] outline-none lg:grid-cols-[1.5fr_1fr] lg:grid-rows-1" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <div key={i} className="e-taille relative min-h-[14rem] overflow-hidden"><Art svg={cover(introArt(i, look))} className="absolute inset-0 [&>svg]:!h-full" /></div>
          <div className="mx-auto flex w-full max-w-xl flex-col justify-center border-t-4 border-[#f3cf3c] px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:border-t-0 lg:border-l-4 lg:px-10">
            {i === 0 ? <p className="mb-4 text-3xl sm:text-4xl"><Poutres ink="soufre">{t.name}</Poutres></p> : null}
            <h2 className="text-2xl sm:text-3xl">{p.t}</h2>
            <p key={`x${i}`} className="e-leve mt-2 min-h-[5.2rem] text-lg leading-snug" aria-live="polite">{p.x}</p>
            {last ? <p className="mt-1 font-bold">{t.sound.ask}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {last ? <><button type="button" className="e-plaque soufre" onClick={() => pick(true)}>{t.sound.on}</button><button type="button" className="e-plaque pierre" onClick={() => pick(false)}>{t.sound.off}</button></>
                : <><button type="button" className="e-plaque" onClick={() => setI(i + 1)}>{t.next}</button><button type="button" className="e-lien px-2" onClick={close}>{t.skip}</button></>}
              <span className="ml-auto flex" aria-hidden>{t.intro.map((_, k) => <Spark key={k} on={k <= i} className={k <= i ? "w-6" : "w-6 invert"} />)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
