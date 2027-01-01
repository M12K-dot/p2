"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SparkAudio } from "@p2/game/src/age-de-l-etincelle/sound";
import type { SoundName } from "@p2/game/src/age-de-l-etincelle/types";
import { useE } from "@/i18n/etincelle-client";
import { cn } from "@/lib/cn";

type Prefs = { effects: boolean; music: boolean };
type Ambiance = Prefs & { play(n: SoundName): void; set(p: Partial<Prefs>): void };
const KEY = "p2-etincelle-son", Ctx = createContext<Ambiance>({ effects: false, music: false, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);

/** Bruits et musique de l'univers. Coupés tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ effects: false, music: false }), audio = useRef<SparkAudio | null>(null);
  useEffect(() => {
    let p: Prefs = { effects: false, music: false };
    try { p = { ...p, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>) }; } catch { /* réglage illisible : silence */ }
    setPrefs(p); const a = (audio.current = new SparkAudio(p.effects, p.music));
    // le navigateur n'autorise le son qu'après un geste
    const wake = () => a.wake(), hush = () => { if (document.hidden) a.set(a.effects, false); else { try { a.set(a.effects, !!(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>).music); } catch { /* rien */ } } };
    window.addEventListener("pointerdown", wake, { once: true }); document.addEventListener("visibilitychange", hush);
    return () => { window.removeEventListener("pointerdown", wake); document.removeEventListener("visibilitychange", hush); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Prefs>) => setPrefs((old) => { const p = { ...old, ...c }; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée */ } audio.current?.set(p.effects, p.music); return p; }), []);
  const play = useCallback((n: SoundName) => audio.current?.play(n), []);
  return <Ctx.Provider value={useMemo(() => ({ ...prefs, play, set }), [prefs, play, set])}>{children}</Ctx.Provider>;
}

/** Deux interrupteurs : l'enclume pour les bruits, la sanza pour la musique. */
export function SoundSwitch({ dark }: { dark?: boolean }) {
  const a = useAmbiance(), t = useE().sound;
  const one = (on: boolean, label: string, flip: () => void, d: string) => (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={flip} className={cn("grid size-11 place-items-center", dark ? "text-[#f1f4ea]" : "text-encre")}>
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d={d} fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" opacity={on ? 1 : 0.45} />{on ? null : <path d="M3 3 21 21" stroke="#d9553f" strokeWidth="3" />}</svg>
    </button>
  );
  return <div role="group" aria-label={t.title} className="flex">{one(a.effects, t.effects, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("etincelle"), 60); }, "M2 7H22C21 11 17 12 15 12V15H18V20H6V15H9V12C5 12 3 10 2 7ZM11 5 10 1M14 5 16 2")}{one(a.music, t.music, () => a.set({ music: !a.music }), "M4 9H20V21H4ZM6 3H8V9H6ZM10 1H12V9H10ZM14 3H16V9H14ZM18 5H20V9H18Z")}</div>;
}
