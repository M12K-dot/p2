"use client";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { CartesHandle, Geste, SceneEvent, SceneModel, Son } from "@p2/game/src/cent-cartes";
import { hauteurScene } from "@p2/game/src/cent-cartes/scenes";
import { dispose, estDuel } from "@p2/game/src/cent-cartes/table";

export type SceneRef = { play(ev: SceneEvent[], apres: SceneModel): Promise<void> };
/** Sous cette largeur, la page défile et la scène prend la hauteur qu'il lui faut. */
const GRAND = "(min-width: 1024px)";
/**
 * La scène animée. Elle prend la hauteur que demandent ses cartes : rien n'est jamais coupé, c'est la page qui
 * défile. Muette pour un lecteur d'écran : tout ce qu'elle montre est écrit à côté.
 */
export function Scene({ model, garde, onPick, onGeste, sound, className, ref }: { model: SceneModel; /** Le récit tient la scène : on ne la redessine pas. */ garde: boolean; onPick: (c: unknown) => void; onGeste: (g: Geste) => void; sound: (n: Son) => void; className?: string; ref?: Ref<SceneRef> }) {
  const cadre = useRef<HTMLDivElement>(null), boite = useRef<HTMLDivElement>(null), h = useRef<CartesHandle | null>(null), pret = useRef<Promise<void>>(Promise.resolve()), vif = useRef({ model, onPick, onGeste, sound, garde }), haut = useRef<number | undefined>(undefined);
  /** Le plateau caché garde les cases du plateau regardé. */
  const avec = (m: SceneModel): SceneModel => {
    if (!m.defi) { haut.current = undefined; return m; } const W = boite.current?.clientWidth || 360;
    if (m.defi.vue.phase === "regard") { haut.current = dispose(m.defi, W, { duel: estDuel(m.mode), mots: { reste: "", choix: "" } }).case; return m; }
    return haut.current === undefined ? m : { ...m, defi: { ...m.defi, case: haut.current } };
  };
  const taille = (m: SceneModel, plancher = 0) => {
    const el = boite.current!, W = el.clientWidth || 360, place = window.matchMedia(GRAND).matches ? cadre.current?.clientHeight ?? 0 : 0, H = Math.max(hauteurScene(m, W), place, plancher);
    if (el.style.height !== `${H}px`) el.style.height = `${H}px`; return [W, H] as const;
  };
  useEffect(() => { vif.current = { model, onPick, onGeste, sound, garde }; if (garde) return; const m = avec(model); const [W, H] = taille(m); if (h.current) { h.current.resize(W, H); h.current.set(m); } });
  useEffect(() => {
    const el = boite.current!; let parti = false, guet: ResizeObserver | null = null, t: ReturnType<typeof setTimeout>; taille(avec(vif.current.model));
    pret.current = import("@p2/game/src/cent-cartes").then(async ({ mountCartes }) => {
      const x = await mountCartes(el, avec(vif.current.model), { reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches, onPick: (c) => vif.current.onPick(c), onGeste: (c) => vif.current.onGeste(c), sound: (n) => vif.current.sound(n) });
      if (parti) { x.destroy(); return; }
      h.current = x; if (!vif.current.garde) { const m = avec(vif.current.model), [W, H] = taille(m); x.resize(W, H); x.set(m); }
      guet = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (parti || vif.current.garde || el.clientWidth < 40) return; const [W, H] = taille(avec(vif.current.model)); x.resize(W, H); }, 120); }); guet.observe(cadre.current!);
    }).catch((e) => { console.error(e); });
    return () => { parti = true; clearTimeout(t); guet?.disconnect(); h.current?.destroy(); h.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // un onglet caché n'anime rien : la partie n'attend jamais plus de douze secondes
  useImperativeHandle(ref, () => ({ play: async (e, n) => {
    await pret.current; if (!h.current) return; const avant = { ...vif.current.model, can: false, picks: [], defi: null }, [W, H] = taille(avant, hauteurScene(n, boite.current?.clientWidth || 360)); haut.current = undefined;
    h.current.set(avant); h.current.resize(W, H); await Promise.race([h.current.play(e, n), new Promise<void>((r) => setTimeout(r, 12_000))]);
  } }), []);
  return <div ref={cadre} className={className}><div ref={boite} className="w-full" /></div>;
}
