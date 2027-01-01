"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { useB } from "@/i18n/bureau-client";
import { useAmbiance } from "./ambiance";
import { Art, cover, introArt } from "./art";

const SEEN = "p2-ombres-histoire";
/** L'arrivée à Port-Brume, à la première visite : quatre gravures, puis le choix du son. */
export function RecitDebut({ first, look }: { first: boolean; look: Look }) {
  const b = useB(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === b.intro.length - 1, x = b.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); };
  const sound = (on: boolean) => { a.set({ effects: on, music: on }); close(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="lien">{b.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={b.name} className="fixed inset-0 z-50 overflow-hidden bg-[var(--noir)] outline-none" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <Art key={i} svg={cover(introArt(i, look))} className="ouvre absolute inset-0 max-md:bottom-[38%] [&>svg]:h-full" />
          <div key={`t${i}`} className="papier pose absolute inset-x-0 bottom-0 flex min-h-[40%] flex-col px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:inset-x-auto md:right-0 md:bottom-0 md:h-full md:w-[25rem] md:justify-end md:px-8">
            <h2 className="text-3xl md:text-4xl">{i === 0 ? <span className="store">{b.name}</span> : x.t}</h2>
            <p className="deposition mt-3 text-xl leading-snug" aria-live="polite">{x.x}</p>
            {last ? <p className="mt-2 font-bold">{b.sound.ask}</p> : null}
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-5 md:mt-6">
              {last ? <><button type="button" className="faisceau fil" onClick={() => sound(true)}>{b.sound.on}</button><button type="button" className="faisceau encre" onClick={() => sound(false)}>{b.sound.off}</button></> : <><button type="button" className="faisceau fil" onClick={() => setI(i + 1)}>{b.next}</button><button type="button" className="lien" onClick={close}>{b.skip}</button></>}
              <span className="ml-auto tabular-nums" aria-hidden>{i + 1} / {b.intro.length}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
