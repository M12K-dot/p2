"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Son } from "@p2/game/src/six-sur-le-terrain/planche";
import { SixSon } from "@p2/game/src/six-sur-le-terrain/son";
import { useSix } from "@/i18n/six-client";
import { cn } from "@/lib/cn";

type Reglage = { effects: boolean; music: boolean };
type Ambiance = Reglage & { play(n: Son): void; set(p: Partial<Reglage>): void };
const CLE = "p2-hangar-son", Ctx = createContext<Ambiance>({ effects: false, music: false, play: () => {}, set: () => {} });
export const useAmbiance = () => useContext(Ctx);
const lu = (): Partial<Reglage> => { try { return JSON.parse(localStorage.getItem(CLE) ?? "{}") as Partial<Reglage>; } catch { return {}; } };

/** Bruits et fanfare. Muets tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [r, setR] = useState<Reglage>({ effects: false, music: false }), son = useRef<SixSon | null>(null);
  useEffect(() => {
    const p = { effects: false, music: false, ...lu() }, a = (son.current = new SixSon(p.effects, p.music)); setR(p);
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
  const a = useAmbiance(), t = useSix().son;
  const un = (on: boolean, nom: string, tourne: () => void, d: string) => <button type="button" aria-pressed={on} aria-label={nom} title={nom} onClick={tourne} className={cn("grid size-11 place-items-center", clair ? "text-white" : "text-[#1c1a4a]")}><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d={d} fill="currentColor" opacity={on ? 1 : 0.45} />{on ? null : <path d="M3 21 21 3" stroke="#ec1e79" strokeWidth="3" />}</svg></button>;
  return <div role="group" aria-label={t.titre} className="flex">{un(a.effects, t.bruits, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("sifflet"), 60); }, "M2 9H14V6H22V11H19.500A7 7 0 1 1 6 12H2ZM12.500 17a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z")}{un(a.music, t.musique, () => a.set({ music: !a.music }), "M4 8h16v10H4ZM2 6h20v2H2ZM2 18h20v2H2ZM15 1l5 4h-3l-4-3ZM9 1 4 5h3l4-3Z")}</div>;
}
