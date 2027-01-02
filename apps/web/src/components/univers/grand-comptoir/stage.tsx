"use client";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { ComptoirHandle, SceneEvent, SceneModel, Son } from "@p2/game/src/grand-comptoir";

export type SceneRef = { play(ev: SceneEvent[], apres: SceneModel): Promise<void> };
/** La scène animée. Muette pour un lecteur d'écran : tout ce qu'elle montre est écrit à côté. */
export function Scene({ model, garde, onPick, sound, className, ref }: { model: SceneModel; /** Garde l'image : la manche n'est pas encore racontée. */ garde: boolean; onPick: (c: unknown) => void; sound: (n: Son) => void; className?: string; ref?: Ref<SceneRef> }) {
  const boite = useRef<HTMLDivElement>(null), h = useRef<ComptoirHandle | null>(null), vif = useRef({ model, onPick, sound, garde }), pret = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => { vif.current = { model, onPick, sound, garde }; if (!garde) h.current?.set(model); });
  useEffect(() => {
    const el = boite.current!; let parti = false, taille: ResizeObserver | null = null;
    pret.current = import("@p2/game/src/grand-comptoir").then(async ({ mountComptoir }) => {
      const x = await mountComptoir(el, vif.current.model, { reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches, onPick: (c) => vif.current.onPick(c), sound: (n) => vif.current.sound(n) });
      if (parti) { x.destroy(); return; }
      h.current = x; if (!vif.current.garde) x.set(vif.current.model);
      let t: ReturnType<typeof setTimeout>; taille = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (!parti && el.clientWidth > 40 && el.clientHeight > 40) x.resize(el.clientWidth, el.clientHeight); }, 120); }); taille.observe(el);
    }).catch((e) => { console.error(e); });
    return () => { parti = true; taille?.disconnect(); h.current?.destroy(); h.current = null; };
  }, []);
  // un onglet caché n'anime rien : la partie n'attend jamais plus de douze secondes
  useImperativeHandle(ref, () => ({ play: async (e, n) => { await pret.current; if (!h.current) return; await Promise.race([h.current.play(e, n), new Promise<void>((r) => setTimeout(r, 12_000))]); } }), []);
  return <div ref={boite} className={className} />;
}
