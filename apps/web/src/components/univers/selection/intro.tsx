"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { useAmbiance } from "./ambiance";
import { Art, FLUO, LIME, Mots, introArt } from "./art";
import { useS } from "./text";

const SEEN = "p2-selection-histoire";
/** L'histoire, à la première visite : quatre images, puis le choix du son. On peut la passer et la revoir. */
export function Intro({ first, look }: { first: boolean; look: Look }) {
  const t = useS(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === t.intro.length - 1, p = t.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="lien">{t.replay}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.name} className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[var(--nuit)] text-craie-blanche outline-none" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <div key={i} className="allume relative min-h-[42dvh] flex-1 overflow-hidden border-b-4 border-craie-blanche"><Art svg={introArt(i, look).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')} className="absolute inset-0 [&>svg]:h-full" /></div>
          <div className="mx-auto w-full max-w-2xl px-5 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <h2 className="text-[clamp(1.9rem,8vw,3rem)]"><Mots colors={i === t.intro.length - 1 ? FLUO : LIME}>{i === 0 ? t.name : p.t}</Mots></h2>
            <p key={`x${i}`} className="leve mt-4 min-h-[4.5rem] text-lg leading-snug" aria-live="polite">{p.x}</p>
            {last ? <p className="mt-1 font-bold">{t.sound.ask}</p> : null}
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {last ? <><button type="button" className="depart" onClick={() => { a.set({ effects: true, music: true }); close(); }}>{t.sound.on}</button><button type="button" className="depart chaux" onClick={() => { a.set({ effects: false, music: false }); close(); }}>{t.sound.off}</button></>
                : <><button type="button" className="depart" onClick={() => setI(i + 1)}>{t.next}</button><button type="button" className="lien" onClick={close}>{t.skip}</button></>}
              <span className="ml-auto flex gap-2" aria-hidden>{t.intro.map((_, k) => <i key={k} className="block h-2 w-7 rounded-full" style={{ background: k <= i ? "#d9ff43" : "#343d7a" }} />)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
