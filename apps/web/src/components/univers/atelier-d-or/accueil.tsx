"use client";
import { useEffect, useRef, useState } from "react";
import { useA } from "@/i18n/atelier-client";
import { useAmbiance } from "./ambiance";
import { Arrivee, Enseigne } from "./art";

const SEEN = "p2-atelier-arrivee";
/** L'arrivée à l'Atelier, à la première visite : quatre tableaux d'émail, puis le choix du son. */
export function Accueil({ first }: { first: boolean }) {
  const t = useA(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === t.intro.length - 1, x = t.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); };
  const sound = (on: boolean) => { a.set({ effects: on, music: on }); close(); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="lien">{t.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.name} className="fixed inset-0 z-50 overflow-hidden bg-[var(--nuit)] outline-none" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <div key={i} className="deplie absolute inset-0 max-md:bottom-[38%]"><Arrivee n={i + 1} className="h-full w-full" /></div>
          <div key={`t${i}`} className="orf-monte absolute inset-x-0 border-t-[3px] border-[var(--fil)] bg-white text-[var(--nuit)] md:border-t-0 md:border-l-[3px] bottom-0 flex min-h-[40%] flex-col px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:inset-x-auto md:right-0 md:bottom-0 md:h-full md:w-[25rem] md:justify-end md:px-8">
            <h2 className="text-3xl md:text-4xl">{i === 0 ? <Enseigne wide={380} className="[&>svg]:max-h-40">{t.name}</Enseigne> : x.t}</h2>
            <p className="mt-3 text-xl leading-snug" aria-live="polite">{x.x}</p>
            {last ? <p className="mt-2 font-bold">{t.sound.ask}</p> : null}
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-5 md:mt-6">
              {last ? <><button type="button" className="petale" onClick={() => sound(true)}>{t.sound.on}</button><button type="button" className="petale nacre" onClick={() => sound(false)}>{t.sound.off}</button></> : <><button type="button" className="petale" onClick={() => setI(i + 1)}>{t.next}</button><button type="button" className="lien" onClick={close}>{t.skip}</button></>}
              <span className="ml-auto tabular-nums" aria-hidden>{i + 1} / {t.intro.length}</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
