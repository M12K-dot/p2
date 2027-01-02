"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SceauxAudio } from "@p2/game/src/academie-des-sceaux/sound";
import type { SoundName } from "@p2/game/src/academie-des-sceaux/types";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";

type Prefs = { effects: boolean; music: boolean };
type Ambiance = Prefs & { play(n: SoundName): void; set(p: Partial<Prefs>): void };
const KEY = "p2-academie-son", Ctx = createContext<Ambiance>({ effects: false, music: false, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);
const saved = (): Prefs => { try { const p = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>; return { effects: !!p.effects, music: !!p.music }; } catch { return { effects: false, music: false }; } };

/** Bruits et musique. Coupés tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ effects: false, music: false }), audio = useRef<SceauxAudio | null>(null);
  useEffect(() => {
    const p = saved(), a = (audio.current = new SceauxAudio(p.effects, p.music)); setPrefs(p);
    // le navigateur n'autorise le son qu'après un geste, et un onglet caché se tait
    const wake = () => a.wake(), hush = () => a.set(a.effects, !document.hidden && saved().music);
    window.addEventListener("pointerdown", wake, { once: true }); document.addEventListener("visibilitychange", hush);
    return () => { window.removeEventListener("pointerdown", wake); document.removeEventListener("visibilitychange", hush); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Prefs>) => setPrefs((old) => { const p = { ...old, ...c }; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée */ } audio.current?.set(p.effects, p.music); return p; }), []);
  const play = useCallback((n: SoundName) => audio.current?.play(n), []);
  return <Ctx.Provider value={useMemo(() => ({ ...prefs, play, set }), [prefs, play, set])}>{children}</Ctx.Provider>;
}

/** Deux anneaux : bruits, musique. Barrés quand c'est coupé. */
export function Son({ className }: { className?: string }) {
  const a = useAmbiance(), t = useA().sound;
  const one = (on: boolean, label: string, flip: () => void, d: string) => (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={flip} className="grid size-11 place-items-center rounded-full text-[var(--porcelaine)]">
      <svg viewBox="0 0 32 32" className="size-9" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="16" cy="16" r="14.500" stroke={on ? "#e6ff7a" : "#8fc0b2"} opacity={on ? 1 : 0.6} /><path d={d} stroke={on ? "#e6ff7a" : "currentColor"} />{on ? null : <path d="M7 25 25 7" stroke="#ee8f6a" />}</svg>
    </button>
  );
  return <div role="group" aria-label={t.title} className={cn("flex", className)}>{one(a.effects, t.effects, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("lit"), 60); }, "M9 13H12L17 9V23L12 19H9ZM20 13C22 14 22 18 20 19M22.500 10.500C26 13 26 19 22.500 21.500")}{one(a.music, t.music, () => a.set({ music: !a.music }), "M10 9V20M14 8V23M18 10V18M22 9V21M8 9 24 8")}</div>;
}
