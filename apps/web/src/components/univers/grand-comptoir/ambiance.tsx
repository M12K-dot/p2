"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Son } from "@p2/game/src/grand-comptoir/planche";
import { ComptoirSon } from "@p2/game/src/grand-comptoir/son";
import { useG } from "@/i18n/comptoir-client";
import { cn } from "@/lib/cn";

type Reglage = { effects: boolean; music: boolean };
type Ambiance = Reglage & { play(n: Son): void; set(p: Partial<Reglage>): void };
const CLE = "p2-comptoir-son", Ctx = createContext<Ambiance>({ effects: false, music: false, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);
const lu = (): Partial<Reglage> => { try { return JSON.parse(localStorage.getItem(CLE) ?? "{}") as Partial<Reglage>; } catch { return {}; } };

/** Bruits et musique. Muets tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [r, setR] = useState<Reglage>({ effects: false, music: false }), son = useRef<ComptoirSon | null>(null);
  useEffect(() => {
    const p = { effects: false, music: false, ...lu() }, a = (son.current = new ComptoirSon(p.effects, p.music)); setR(p);
    // le navigateur n'autorise le son qu'après un geste ; un onglet caché se tait
    const reveil = () => a.wake(), cache = () => a.set(a.effects, document.hidden ? false : !!lu().music);
    window.addEventListener("pointerdown", reveil, { once: true }); document.addEventListener("visibilitychange", cache);
    return () => { window.removeEventListener("pointerdown", reveil); document.removeEventListener("visibilitychange", cache); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Reglage>) => setR((v) => { const p = { ...v, ...c }; try { localStorage.setItem(CLE, JSON.stringify(p)); } catch { /* navigation privée */ } son.current?.set(p.effects, p.music); return p; }), []);
  const play = useCallback((n: Son) => son.current?.play(n), []);
  return <Ctx.Provider value={useMemo(() => ({ ...r, play, set }), [r, play, set])}>{children}</Ctx.Provider>;
}

/** Deux interrupteurs : bruits, musique. */
export function Sons({ clair }: { clair?: boolean } = {}) {
  const a = useAmbiance(), t = useG().son;
  const un = (on: boolean, nom: string, tourne: () => void, d: string) => <button type="button" aria-pressed={on} aria-label={nom} title={nom} onClick={tourne} className={cn("grid size-11 place-items-center", clair ? "text-[#fde3d2]" : "text-[#22134f]")}><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d={d} fill="currentColor" opacity={on ? 1 : 0.5} />{on ? null : <path d="M3 21 21 3" stroke="#e0331c" strokeWidth="2.500" />}</svg></button>;
  return <div role="group" aria-label={t.titre} className="flex">{un(a.effects, t.bruits, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("jeton"), 60); }, "M4 14C4 7 9 4 12 4s8 3 8 10l2 3H2ZM9 19h6c0 2-1.300 3-3 3s-3-1-3-3Z")}{un(a.music, t.musique, () => a.set({ music: !a.music }), "M12 2 8 14a6 6 0 1 0 8 0ZM12 13a4.500 4.500 0 0 1 0 9ZM11 2h2V0h-2Z")}</div>;
}
