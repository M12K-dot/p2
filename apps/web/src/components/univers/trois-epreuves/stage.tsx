"use client";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { EpreuveHandle, SceneEvent, SceneModel, SoundName } from "@p2/game/src/trois-epreuves/types";

export type StageRef = { play(events: SceneEvent[], next: SceneModel): Promise<void> };
/** Le décor animé. Muet pour un lecteur d'écran : tout ce qu'il montre est écrit à côté. */
export function Stage({ model, hold, onPick, sound, className, ref }: { model: SceneModel; /** Garde l'image actuelle : la manche n'est pas encore racontée. */ hold: boolean; onPick: (c: unknown) => void; sound: (n: SoundName) => void; className?: string; ref?: Ref<StageRef> }) {
  const box = useRef<HTMLDivElement>(null), h = useRef<EpreuveHandle | null>(null), live = useRef({ model, onPick, sound, hold }), ready = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => { live.current = { model, onPick, sound, hold }; if (!hold) h.current?.set(model); });
  useEffect(() => {
    const el = box.current!; let gone = false, size: ResizeObserver | null = null, t: ReturnType<typeof setTimeout>;
    ready.current = import("@p2/game/src/trois-epreuves").then(async ({ mountEpreuve }) => {
      if (gone) return;
      const x = await mountEpreuve(el, live.current.model, { reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches, onPick: (c) => live.current.onPick(c), sound: (n) => live.current.sound(n) });
      if (gone) { x.destroy(); return; }
      h.current = x; if (!live.current.hold) x.set(live.current.model);
      size = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (!gone && el.clientWidth > 40 && el.clientHeight > 40) x.resize(el.clientWidth, el.clientHeight); }, 120); }); size.observe(el);
    }).catch((e) => { console.error(e); });
    return () => { gone = true; clearTimeout(t); size?.disconnect(); h.current?.destroy(); h.current = null; };
  }, []);
  // un onglet caché n'anime rien : on ne fait jamais attendre la partie plus de quinze secondes
  useImperativeHandle(ref, () => ({ play: async (e, n) => { await ready.current; if (!h.current) return; await Promise.race([h.current.play(e, n), new Promise<void>((r) => setTimeout(r, 15_000))]); } }), []);
  return <div ref={box} className={className} />;
}
