"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { useA } from "@/i18n/univers-academie-client";
import { useAmbiance } from "./ambiance";
import { Art, histoire, plein } from "./art";

const SEEN = "p2-academie-histoire";
/** L'histoire, à la première visite : quatre images en plein écran, puis le choix du son. On peut la passer et la revoir. */
export function Intro({ first, look }: { first: boolean; look: Look }) {
  const t = useA(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === t.intro.length - 1, p = t.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="lien">{t.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.name} className="fixed inset-0 z-50 overflow-hidden bg-[var(--abysse)] outline-none" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <Art key={i} svg={plein(histoire(i, look))} className="ouvre absolute inset-x-0 top-0 h-[68%] [&>svg]:h-full" />
          <div className="absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,#061a1d_7rem)] pt-28">
            <div className="mx-auto max-w-2xl px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <h2 className="text-[clamp(1.9rem,7vw,3rem)]">{p.t}</h2>
              <p key={`x${i}`} className="leve mt-3 min-h-[5.2rem] max-w-prose text-lg leading-snug" aria-live="polite">{p.x}</p>
              {last ? <p className="mt-1 text-[var(--aube)]">{t.sound.ask}</p> : null}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {last ? <><button type="button" className="galet" onClick={() => { a.set({ effects: true, music: true }); close(); }}>{t.sound.on}</button><button type="button" className="galet creux" onClick={() => { a.set({ effects: false, music: false }); close(); }}>{t.sound.off}</button></>
                  : <><button type="button" className="galet" onClick={() => setI(i + 1)}>{t.next}</button><button type="button" className="lien px-2" onClick={close}>{t.skip}</button></>}
                <span className="ml-auto flex gap-2" aria-hidden>{t.intro.map((_, k) => <i key={k} className="block size-2.5 rounded-full" style={{ background: k <= i ? "var(--citron)" : "transparent", boxShadow: "inset 0 0 0 1.5px var(--brume)" }} />)}</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
