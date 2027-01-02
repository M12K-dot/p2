"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { useU } from "@/i18n/univers-client";
import { useAmbiance } from "./ambiance";
import { Art, Lettres, introArt } from "./art";

const SEEN = "p2-furtif-histoire";
/** L'histoire, à la première visite : quatre images, puis le choix du son. On peut la passer et la revoir. */
export function Intro({ first, look }: { first: boolean; look: Look }) {
  const t = useU().f, a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === t.intro.length - 1;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); };
  const p = t.intro[i]!;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="min-h-11 px-2 font-bold underline decoration-2 underline-offset-4">{t.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.name} className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#1d1420] text-[#fff8e8] outline-none nuit" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <div key={i} className="iris relative min-h-0 flex-1 overflow-hidden"><Art svg={introArt(i, look).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')} className="absolute inset-0 [&>svg]:h-full" /></div>
          <div className="mx-auto w-full max-w-2xl px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <h2 className="text-3xl sm:text-4xl">{i === 0 ? <Lettres inks={[1, 0, 2, 3]}>{t.name}</Lettres> : p.t}</h2>
            <p key={`x${i}`} className="monte mt-3 min-h-[4.5rem] text-lg leading-snug" aria-live="polite">{p.x}</p>
            {last ? <p className="mt-1 font-bold">{t.sound.ask}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {last ? <><button type="button" className="ticket" onClick={() => { a.set({ effects: true, music: true }); close(); }}>{t.sound.on}</button><button type="button" className="ticket jaune" onClick={() => { a.set({ effects: false, music: false }); close(); }}>{t.sound.off}</button></>
                : <><button type="button" className="ticket" onClick={() => setI(i + 1)}>{t.next}</button><button type="button" className="min-h-11 px-3 font-bold underline decoration-2 underline-offset-4" onClick={close}>{t.skip}</button></>}
              <span className="ml-auto flex gap-1.5" aria-hidden>{t.intro.map((_, k) => <i key={k} className="block h-2.5 w-5" style={{ background: k <= i ? "#ffc61a" : "#3b2542" }} />)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
