"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { useR } from "@/i18n/royaume-client";
import { useAmbiance } from "./ambiance";
import { Art, cover, introArt } from "./art";

const SEEN = "p2-royaume-histoire";
/** L'arrivée au royaume, à la première visite : quatre cases à parcourir, puis le choix du son. */
export function RecitDebut({ first, look }: { first: boolean; look: Look }) {
  const r = useR(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === r.intro.length - 1, x = r.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); };
  const sound = (on: boolean) => { a.set({ effects: on, music: on }); close(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="r-lien">{r.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={r.name} className="fixed inset-0 z-50 overflow-hidden bg-[var(--violet)] outline-none" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <Art key={i} svg={cover(introArt(i, look))} className="r-ouvre absolute inset-0 max-md:bottom-[34%] [&>svg]:h-full" />
          <div key={`t${i}`} className="r-pose r-bois absolute inset-x-3 bottom-4 flex min-h-[36%] flex-col px-5 pt-5 pb-4 md:inset-x-auto md:bottom-10 md:left-1/2 md:min-h-0 md:w-[42rem] md:-translate-x-1/2 md:px-8">
            <h2 className="text-3xl md:text-4xl">{x.t}</h2>
            <p className="mt-2 text-xl leading-snug" aria-live="polite">{x.x}</p>
            {last ? <p className="mt-2 font-bold">{r.sound.ask}</p> : null}
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
              {last ? <><button type="button" className="r-bois r-touche rose" onClick={() => sound(true)}>{r.sound.on}</button><button type="button" className="r-bois r-touche violet" onClick={() => sound(false)}>{r.sound.off}</button></> : <><button type="button" className="r-bois r-touche rose" onClick={() => setI(i + 1)}>{r.next}</button><button type="button" className="r-lien" onClick={close}>{r.skip}</button></>}
              <span className="ml-auto flex gap-1.5" aria-hidden>{r.intro.map((_, k) => <i key={k} className="block size-4" style={{ background: k === i ? "var(--cerise)" : k % 2 ? "var(--sable)" : "var(--lilas)" }} />)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
