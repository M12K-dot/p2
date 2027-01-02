"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Son } from "@p2/game/src/cent-cartes/trame";
import { CartesSon } from "@p2/game/src/cent-cartes/son";
import { useC } from "@/i18n/cent-cartes-client";
import { cn } from "@/lib/cn";

type Reglage = { effects: boolean; music: boolean };
type Ambiance = Reglage & { /** L'élève a demandé le silence : Tala ne lit que si on l'en prie. */ muet: boolean; play(n: Son): void; set(p: Partial<Reglage>): void; baisse(oui: boolean): void };
const CLE = "p2-cent-cartes-son", Ctx = createContext<Ambiance>({ effects: false, music: false, muet: false, play: () => {}, set: () => {}, baisse: () => {} });
export const useAmbiance = () => useContext(Ctx);
const lu = (): Partial<Reglage> => { try { return JSON.parse(localStorage.getItem(CLE) ?? "{}") as Partial<Reglage>; } catch { return {}; } };

/** Bruits et musique. Muets tant que l'élève ne les demande pas ; son choix reste sur cet appareil. */
export function AmbianceProvider({ children }: { children: ReactNode }) {
  const [r, setR] = useState<Reglage & { muet: boolean }>({ effects: false, music: false, muet: false }), son = useRef<CartesSon | null>(null);
  useEffect(() => {
    const l = lu(), p = { effects: false, music: false, ...l }, a = (son.current = new CartesSon(p.effects, p.music)); setR({ ...p, muet: l.effects === false });
    // le navigateur n'autorise le son qu'après un geste ; un onglet caché se tait
    const reveil = () => a.wake(), cache = () => a.set(a.effects, document.hidden ? false : !!lu().music);
    window.addEventListener("pointerdown", reveil, { once: true }); document.addEventListener("visibilitychange", cache);
    return () => { window.removeEventListener("pointerdown", reveil); document.removeEventListener("visibilitychange", cache); a.close(); };
  }, []);
  const set = useCallback((c: Partial<Reglage>) => setR((v) => { const p = { effects: v.effects, music: v.music, ...c }; try { localStorage.setItem(CLE, JSON.stringify(p)); } catch { /* navigation privée */ } son.current?.set(p.effects, p.music); return { ...p, muet: !p.effects }; }), []);
  const play = useCallback((n: Son) => son.current?.play(n), []), baisse = useCallback((oui: boolean) => son.current?.baisse(oui), []);
  return <Ctx.Provider value={useMemo(() => ({ ...r, play, set, baisse }), [r, play, set, baisse])}>{children}</Ctx.Provider>;
}

/** Deux interrupteurs : bruits, musique. */
export function Sons({ clair }: { clair?: boolean } = {}) {
  const a = useAmbiance(), t = useC().son;
  const un = (on: boolean, nom: string, tourne: () => void, d: string) => <button type="button" aria-pressed={on} aria-label={nom} title={nom} onClick={tourne} className={cn("grid size-11 place-items-center", clair ? "text-[#fffaf0]" : "text-[#0c2780]")}><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d={d} fill="currentColor" opacity={on ? 1 : 0.5} />{on ? null : <path d="M3 21 21 3" stroke="#e23b2e" strokeWidth="2.600" strokeLinecap="round" />}</svg></button>;
  return <div role="group" aria-label={t.titre} className="flex">{un(a.effects, t.bruits, () => { a.set({ effects: !a.effects }); if (!a.effects) setTimeout(() => a.play("juste"), 60); }, "M4 5c0-1.700 3.600-3 8-3s8 1.300 8 3-3.600 3-8 3-8-1.300-8-3Zm0 3c1.600 1.300 4.600 2 8 2s6.400-.700 8-2l-2 11c-.300 1.700-2.800 3-6 3s-5.700-1.300-6-3Z")}{un(a.music, t.musique, () => a.set({ music: !a.music }), "M9 17.500A3.500 3.500 0 1 1 7 14.300V4l13-2v12.500a3.500 3.500 0 1 1-2-3.200V6.200L9 7.600Z")}</div>;
}
