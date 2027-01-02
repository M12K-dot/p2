"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FurtiveAudio } from "@p2/game/src/furtive/sound";
import type { SoundName } from "@p2/game/src/furtive/types";
import { useU } from "@/i18n/univers-client";
import { cn } from "@/lib/cn";

type Prefs = { effects: boolean; music: boolean };
type Ambiance = Prefs & { play(n: SoundName): void; set(p: Partial<Prefs>): void };
const KEY = "p2-furtif-son", Ctx = createContext<Ambiance>({ effects: false, music: false, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);

/** Bruits et musique de l'univers. Coupés tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ effects: false, music: false }), audio = useRef<FurtiveAudio | null>(null);
  useEffect(() => {
    let p: Prefs = { effects: false, music: false };
    try { p = { ...p, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>) }; } catch { /* réglage illisible : silence */ }
    setPrefs(p); const a = (audio.current = new FurtiveAudio(p.effects, p.music));
    // le navigateur n'autorise le son qu'après un geste
    const wake = () => a.wake(), hush = () => { if (document.hidden) a.set(a.effects, false); else { try { a.set(a.effects, !!(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>).music); } catch { /* rien */ } } };
    window.addEventListener("pointerdown", wake, { once: true }); document.addEventListener("visibilitychange", hush);
    return () => { window.removeEventListener("pointerdown", wake); document.removeEventListener("visibilitychange", hush); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Prefs>) => setPrefs((old) => { const p = { ...old, ...c }; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée */ } audio.current?.set(p.effects, p.music); return p; }), []);
  const play = useCallback((n: SoundName) => audio.current?.play(n), []);
  return <Ctx.Provider value={useMemo(() => ({ ...prefs, play, set }), [prefs, play, set])}>{children}</Ctx.Provider>;
}

/** Deux petits tickets : bruits, musique. */
export function SoundSwitch({ dark }: { dark?: boolean }) {
  const a = useAmbiance(), t = useU().f.sound;
  const one = (on: boolean, label: string, flip: () => void, d: string) => (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={flip} className={cn("grid size-11 place-items-center", dark ? "text-[#fff8e8]" : "text-encre")}>
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d={d} fill="currentColor" opacity={on ? 1 : 0.45} />{on ? null : <path d="M3 3 21 21" stroke="#e4361f" strokeWidth="3" />}</svg>
    </button>
  );
  return <div role="group" aria-label={t.title} className="flex">{one(a.effects, t.effects, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("indice"), 60); }, "M3 9H8L14 4V20L8 15H3ZM17 8 19 6C22 9 22 15 19 18L17 16C19 14 19 10 17 8Z")}{one(a.music, t.music, () => a.set({ music: !a.music }), "M9 3 20 5V16A3 3 0 1 1 17 13.500V8L11.500 7V18A3 3 0 1 1 9 15.500Z")}</div>;
}
