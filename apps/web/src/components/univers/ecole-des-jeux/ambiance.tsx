"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SonsEcole } from "@p2/game/src/ecole-des-jeux/sons";
import type { Bruit } from "@p2/game/src/ecole-des-jeux/types";
import { useE } from "@/i18n/ecole-client";
import { cn } from "@/lib/cn";

type Prefs = { effects: boolean; music: boolean };
type Ambiance = Prefs & { play(n: Bruit): void; set(p: Partial<Prefs>): void };
const KEY = "p2-ecole-son", Ctx = createContext<Ambiance>({ effects: false, music: false, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);
const lire = (): Prefs => { try { return { effects: false, music: false, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>) }; } catch { return { effects: false, music: false }; } };

/** Bruits et musique du lycée. Coupés tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceEcole({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ effects: false, music: false }), sons = useRef<SonsEcole | null>(null);
  useEffect(() => {
    const p = lire(); setPrefs(p); const a = (sons.current = new SonsEcole(p.effects, p.music));
    // le navigateur n'autorise le son qu'après un geste ; un onglet caché se tait
    const wake = () => a.wake(), hush = () => a.set(a.effects, document.hidden ? false : lire().music);
    window.addEventListener("pointerdown", wake, { once: true }); document.addEventListener("visibilitychange", hush);
    return () => { window.removeEventListener("pointerdown", wake); document.removeEventListener("visibilitychange", hush); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Prefs>) => setPrefs((old) => { const p = { ...old, ...c }; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée */ } sons.current?.set(p.effects, p.music); return p; }), []);
  const play = useCallback((n: Bruit) => sons.current?.play(n), []);
  return <Ctx.Provider value={useMemo(() => ({ ...prefs, play, set }), [prefs, play, set])}>{children}</Ctx.Provider>;
}
/** Bruits, musique : deux touches. */
export function SonsReglage({ sombre }: { sombre?: boolean }) {
  const a = useAmbiance(), t = useE().sound;
  const one = (on: boolean, label: string, flip: () => void, d: string) => (
    <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={flip} className={cn("grid size-11 place-items-center", sombre ? "text-[#eef5ee]" : "text-encre")}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden><path d={d} fill="currentColor" opacity={on ? 1 : 0.5} />{on ? null : <path d="M4 4 20 20" stroke={sombre ? "#e7a3ba" : "#8a1c45"} strokeWidth="2.5" />}</svg>
    </button>
  );
  return <div role="group" aria-label={t.title} className="flex">{one(a.effects, t.effects, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("jeton"), 60); }, "M3 9H8L14 4V20L8 15H3ZM17 8 19 6C22 9 22 15 19 18L17 16C19 14 19 10 17 8Z")}{one(a.music, t.music, () => a.set({ music: !a.music }), "M9 3 20 5V16A3 3 0 1 1 17 13.500V8L11.500 7V18A3 3 0 1 1 9 15.500Z")}</div>;
}
