"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EpreuvesAudio } from "@p2/game/src/trois-epreuves/sound";
import type { SoundName } from "@p2/game/src/trois-epreuves/types";
import { useE } from "@/i18n/trois-epreuves-client";
import { cn } from "@/lib/cn";

type Prefs = { effects: boolean; music: boolean };
type Ambiance = Prefs & { play(n: SoundName): void; set(p: Partial<Prefs>): void };
const KEY = "p2-epreuves-son", OFF: Prefs = { effects: false, music: false }, Ctx = createContext<Ambiance>({ ...OFF, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);
const saved = (): Prefs => { try { return { ...OFF, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>) }; } catch { return OFF; } };

/** Bruits et musique du val. Coupés tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(OFF), audio = useRef<EpreuvesAudio | null>(null);
  useEffect(() => {
    const p = saved(), a = (audio.current = new EpreuvesAudio(p.effects, p.music)); setPrefs(p);
    // le navigateur n'autorise le son qu'après un geste ; un onglet caché se tait
    const wake = () => a.wake(), hush = () => a.set(a.effects, !document.hidden && saved().music);
    window.addEventListener("pointerdown", wake, { once: true }); document.addEventListener("visibilitychange", hush);
    return () => { window.removeEventListener("pointerdown", wake); document.removeEventListener("visibilitychange", hush); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Prefs>) => setPrefs((old) => { const p = { ...old, ...c }; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée */ } audio.current?.set(p.effects, p.music); return p; }), []);
  const play = useCallback((n: SoundName) => audio.current?.play(n), []);
  return <Ctx.Provider value={useMemo(() => ({ ...prefs, play, set }), [prefs, play, set])}>{children}</Ctx.Provider>;
}

/** Deux réglages : le tambour pour les bruits, la corde pour la musique. */
export function SoundSwitch({ dark }: { dark?: boolean }) {
  const a = useAmbiance(), t = useE().sound;
  const one = (on: boolean, label: string, flip: () => void, d: ReactNode) => (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={flip} className={cn("grid size-11 place-items-center", dark ? "text-[#fffaf0]" : "text-encre")}>
      <svg viewBox="0 0 28 28" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><g opacity={on ? 1 : 0.45}>{d}</g>{on ? null : <path d="M5 24 23 4" stroke="#cf5526" strokeWidth="3" />}</svg>
    </button>
  );
  return <div role="group" aria-label={t.title} className="flex">
    {one(a.effects, t.effects, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("tambour"), 60); }, <><ellipse cx="14" cy="9" rx="9" ry="3.6" /><path d="M5 9C5 17 8 22 10 24H18C20 22 23 17 23 9M8 13 12 23M20 13 16 23" /></>)}
    {one(a.music, t.music, () => a.set({ music: !a.music }), <><path d="M18 3C19 10 17 14 13 16" /><path d="M13 14C7 14 4 18 6 22S15 26 17 21 17 15 13 14Z" /><path d="M10 20 19 5M13 21 21 7" /></>)}
  </div>;
}
