"use client";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { AtelierEvent, AtelierHandle, AtelierModel, AtelierSound } from "@p2/game/src/atelier-d-or/types";

export type StageRef = { play(events: AtelierEvent[], next: AtelierModel): Promise<void> };
/** Le décor animé. Muet pour un lecteur d'écran : tout ce qu'il montre est écrit dans le panneau. */
export function Stage({ model, hold, onPick, sound, className, ref }: { model: AtelierModel; /** La manche n'est pas encore racontée : on garde l'image. */ hold: boolean; onPick: (c: Record<string, unknown>) => void; sound: (n: AtelierSound) => void; className?: string; ref?: Ref<StageRef> }) {
  const box = useRef<HTMLDivElement>(null), h = useRef<AtelierHandle | null>(null), live = useRef({ model, onPick, sound, hold }), ready = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => { live.current = { model, onPick, sound, hold }; if (!hold) h.current?.set(model); });
  useEffect(() => {
    const el = box.current!; let gone = false, size: ResizeObserver | null = null;
    ready.current = import("@p2/game/src/atelier-d-or").then(async ({ mountAtelier }) => {
      const x = await mountAtelier(el, live.current.model, { reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches, onPick: (c) => live.current.onPick(c), sound: (n) => live.current.sound(n) });
      if (gone) { x.destroy(); return; }
      h.current = x; if (!live.current.hold) x.set(live.current.model);
      let t: ReturnType<typeof setTimeout>; size = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (!gone && el.clientWidth > 40 && el.clientHeight > 40) x.resize(el.clientWidth, el.clientHeight); }, 120); }); size.observe(el);
    }).catch((e) => { console.error(e); });
    return () => { gone = true; size?.disconnect(); h.current?.destroy(); h.current = null; };
  }, []);
  // un onglet caché n'anime rien : la partie n'attend jamais le décor plus de quatorze secondes
  useImperativeHandle(ref, () => ({ play: async (e, n) => { await ready.current; if (!h.current) return; await Promise.race([h.current.play(e, n), new Promise<void>((r) => setTimeout(r, 14_000))]); } }), []);
  return <div ref={box} className={className} />;
}
