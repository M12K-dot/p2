"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { useC } from "@/i18n/cites-client";
import { useAmbiance } from "./ambiance";
import { Art, cover, histoire } from "./art";

const SEEN = "p2-cites-histoire";
/** L'histoire des Cités Libres, à la première visite : quatre images, puis le choix du son. */
export function Histoire({ first, look }: { first: boolean; look: Look }) {
  const p = useC(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === p.intro.length - 1, x = p.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); };
  const sound = (on: boolean) => { a.set({ effects: on, music: on }); close(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="lien">{p.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={p.name} className="fixed inset-0 z-50 overflow-hidden bg-[var(--nuit)] outline-none" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <Art key={i} svg={cover(histoire(i, look))} className="deploie absolute inset-0 max-md:bottom-[38%] [&>svg]:h-full" />
          <div key={`t${i}`} className="surgit bg-[var(--creme)] absolute inset-x-0 bottom-0 flex min-h-[40%] flex-col px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:inset-x-auto md:right-0 md:bottom-0 md:h-full md:w-[25rem] md:justify-end md:px-8">
            <h2 className="text-3xl md:text-4xl">{i === 0 ? <span className="decoupe encre">{p.name}</span> : x.t}</h2>
            <p className="mt-3 text-xl leading-snug" aria-live="polite">{x.x}</p>
            {last ? <p className="mt-2 font-bold">{p.sound.ask}</p> : null}
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-5 md:mt-6">
              {last ? <><button type="button" className="planche" onClick={() => sound(true)}>{p.sound.on}</button><button type="button" className="planche indigo" onClick={() => sound(false)}>{p.sound.off}</button></> : <><button type="button" className="planche" onClick={() => setI(i + 1)}>{p.next}</button><button type="button" className="lien" onClick={close}>{p.skip}</button></>}
              <span className="ml-auto tabular-nums" aria-hidden>{i + 1} / {p.intro.length}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
