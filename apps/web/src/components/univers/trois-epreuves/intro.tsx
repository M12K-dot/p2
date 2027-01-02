"use client";
import { useEffect, useRef, useState } from "react";
import type { Look } from "@p2/pedagogy/client";
import { useE } from "@/i18n/trois-epreuves-client";
import { useAmbiance } from "./ambiance";
import { Candidat, Ecaille, Maitre, image } from "./art";

const SEEN = "p2-epreuves-histoire";
/** Deux camarades à écharpe pour l'image des équipes : des visages fixes, jamais ceux d'un élève. */
const AMIS: Look[] = [{ hair: 6, hairColor: 4, skin: 1, eyes: 0, mark: 2, outfit: 2 }, { hair: 0, hairColor: 3, skin: 2, eyes: 1, mark: 4, outfit: 1 }];
/** L'histoire, à la première visite : quatre images, puis le choix du son. On peut la passer et la revoir. */
export function Intro({ first, look }: { first: boolean; look: Look }) {
  const t = useE(), a = useAmbiance(), [open, setOpen] = useState(first), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null), last = i === t.intro.length - 1, p = t.intro[i]!;
  useEffect(() => { try { if (localStorage.getItem(SEEN)) setOpen(false); } catch { /* navigation privée : on montre */ } }, []);
  useEffect(() => { if (open) box.current?.focus(); }, [open, i]);
  const close = () => { try { localStorage.setItem(SEEN, "1"); } catch { /* rien */ } setOpen(false); setI(0); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="lien px-2">{t.replayIntro}</button>
      {open ? (
        <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t.name} className="sombre fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[var(--nuit)] outline-none" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <div className="relative min-h-64 flex-1 overflow-hidden border-b-4 border-encre">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={i} src={image(["val", "aube", "soir", "jour"][i]!)} alt="" className="apparait absolute inset-0 size-full object-cover object-[50%_35%]" />
            <div key={`p${i}`} className="leve absolute inset-x-0 bottom-0 mx-auto flex max-w-xl items-end justify-center gap-2 px-4">
              {i === 1 ? <><Candidat look={AMIS[0]!} className="w-1/4" /><Candidat look={look} pose="victoire" className="w-1/3" /><Candidat look={AMIS[1]!} className="w-1/4" /></> : i === 2 ? ([0, 1, 2] as const).map((k) => <Maitre key={k} i={k} className="w-1/3" />) : i === 3 ? <><Ecaille className="w-2/5" /><Candidat look={look} className="w-1/3" /></> : null}
            </div>
          </div>
          <div className="mx-auto w-full max-w-2xl px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div key={`r${i}`} className="rouleau deroule">
              <h2 className="text-4xl sm:text-5xl">{i === 0 ? t.name : p.t}</h2><p className="mt-2 min-h-[4.5rem] text-lg leading-snug" aria-live="polite">{p.x}</p>
              {last ? <p className="font-bold">{t.sound.ask}</p> : null}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {last ? <><button type="button" className="galet" onClick={() => { a.set({ effects: true, music: true }); close(); }}>{t.sound.on}</button><button type="button" className="galet clair" onClick={() => { a.set({ effects: false, music: false }); close(); }}>{t.sound.off}</button></>
                  : <><button type="button" className="galet" onClick={() => setI(i + 1)}>{t.next}</button><button type="button" className="lien px-3" onClick={close}>{t.skip}</button></>}
                <span className="ml-auto flex gap-1.5" aria-hidden>{t.intro.map((_, k) => <i key={k} className="block size-3 rounded-full border-2 border-encre" style={{ background: k <= i ? "#f08a33" : "transparent" }} />)}</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
