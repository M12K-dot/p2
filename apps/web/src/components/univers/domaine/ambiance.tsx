"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DuskAudio } from "@p2/game/src/domaine/sound";
import type { SoundName } from "@p2/game/src/domaine/types";
import { useD } from "@/i18n/domaine-client";
import { cn } from "@/lib/cn";

type Prefs = { effects: boolean; music: boolean };
type Ambiance = Prefs & { play(n: SoundName): void; set(p: Partial<Prefs>): void };
const KEY = "p2-domaine-son", Ctx = createContext<Ambiance>({ effects: false, music: false, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);

/** Bruits et musique de l'univers. Coupés tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ effects: false, music: false }), audio = useRef<DuskAudio | null>(null);
  useEffect(() => {
    let p: Prefs = { effects: false, music: false };
    try { p = { ...p, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>) }; } catch { /* réglage illisible : silence */ }
    setPrefs(p); const a = (audio.current = new DuskAudio(p.effects, p.music));
    // le navigateur n'autorise le son qu'après un geste
    const wake = () => a.wake(), hush = () => { if (document.hidden) a.set(a.effects, false); else { try { a.set(a.effects, !!(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>).music); } catch { /* rien */ } } };
    window.addEventListener("pointerdown", wake, { once: true }); document.addEventListener("visibilitychange", hush);
    return () => { window.removeEventListener("pointerdown", wake); document.removeEventListener("visibilitychange", hush); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Prefs>) => setPrefs((old) => { const p = { ...old, ...c }; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée */ } audio.current?.set(p.effects, p.music); return p; }), []);
  const play = useCallback((n: SoundName) => audio.current?.play(n), []);
  return <Ctx.Provider value={useMemo(() => ({ ...prefs, play, set }), [prefs, play, set])}>{children}</Ctx.Provider>;
}

/** Deux interrupteurs : la cloche pour les bruits, la boîte à musique pour la musique. */
export function SoundSwitch({ dark }: { dark?: boolean }) {
  const a = useAmbiance(), t = useD().sound;
  const one = (on: boolean, label: string, flip: () => void, d: string) => (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={flip} className={cn("grid size-11 place-items-center", dark ? "text-[#fff6ea]" : "text-encre")}>
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d={d} fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" opacity={on ? 1 : 0.45} />{on ? null : <path d="M3 3 21 21" stroke="#ef5b4c" strokeWidth="3" />}</svg>
    </button>
  );
  return <div role="group" aria-label={t.title} className="flex">{one(a.effects, t.effects, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("cle"), 60); }, "M12 2V4M12 4C7.500 4 6.500 8 6.500 12L4 17.500H20L17.500 12C17.500 8 16.500 4 12 4ZM10 20H14")}{one(a.music, t.music, () => a.set({ music: !a.music }), "M3 10H17V21H3ZM6 10V6H8V10M10 10V4H12V10M14 10V7H15V10M17 15H21V11")}</div>;
}
