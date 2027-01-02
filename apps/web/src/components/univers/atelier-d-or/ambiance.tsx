"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AtelierAudio } from "@p2/game/src/atelier-d-or/sons";
import type { AtelierSound } from "@p2/game/src/atelier-d-or/types";
import { useA } from "@/i18n/atelier-client";
import { cn } from "@/lib/cn";

type Prefs = { effects: boolean; music: boolean };
type Ambiance = Prefs & { play(n: AtelierSound): void; set(p: Partial<Prefs>): void };
const KEY = "p2-atelier-son", Ctx = createContext<Ambiance>({ effects: false, music: false, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);
const stored = (): Prefs => { try { return { effects: false, music: false, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>) }; } catch { return { effects: false, music: false }; } };

/** Bruits et musique de L'Atelier. Muets tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ effects: false, music: false }), audio = useRef<AtelierAudio | null>(null);
  useEffect(() => {
    const p = stored(); setPrefs(p); const a = (audio.current = new AtelierAudio(p.effects, p.music));
    const wake = () => a.wake(), hush = () => a.set(a.effets, !document.hidden && stored().music);
    window.addEventListener("pointerdown", wake, { once: true }); document.addEventListener("visibilitychange", hush);
    return () => { window.removeEventListener("pointerdown", wake); document.removeEventListener("visibilitychange", hush); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Prefs>) => setPrefs((old) => { const p = { ...old, ...c }; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée */ } audio.current?.set(p.effects, p.music); return p; }), []);
  const play = useCallback((n: AtelierSound) => audio.current?.play(n), []);
  return <Ctx.Provider value={useMemo(() => ({ ...prefs, play, set }), [prefs, play, set])}>{children}</Ctx.Provider>;
}
/** Deux interrupteurs : bruits, musique. */
export function SoundSwitch() {
  const a = useAmbiance(), t = useA().sound;
  const one = (on: boolean, label: string, flip: () => void, d: string) => <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={flip} className="grid size-11 place-items-center"><svg viewBox="0 0 24 24" className="size-6" aria-hidden><path d={d} className={cn(on ? "fill-[var(--cobalt)]" : "fill-current opacity-50")} />{on ? null : <path d="M4 20 20 4" stroke="var(--vermillon)" strokeWidth="2.500" />}</svg></button>;
  return <div role="group" aria-label={t.title} className="flex">{one(a.effects, t.effects, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("sonne"), 60); }, "M4 9H8L13 4.500V19.500L8 15H4ZM16 8.500C18 10.500 18 13.500 16 15.500L17.500 17C20.500 14 20.500 10 17.500 7Z")}{one(a.music, t.music, () => a.set({ music: !a.music }), "M8 5 19 3V15.500A3 2.500 0 1 1 17 13.200V7L10 8.300V18A3 2.500 0 1 1 8 15.700Z")}</div>;
}
