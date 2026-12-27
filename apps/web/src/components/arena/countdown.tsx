"use client";
import { useEffect, useRef, useState } from "react";

const show = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`;
};
/** Compte à rebours calé sur l'heure du serveur : le téléphone de l'élève peut être mal réglé. */
export function Countdown({ until, now, onEnd }: { until: string; now: string; onEnd?: () => void }) {
  const [left, setLeft] = useState(() => new Date(until).getTime() - new Date(now).getTime());
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    const total = new Date(until).getTime() - new Date(now).getTime(), from = performance.now();
    let fired = false;
    const tick = () => { const l = total - (performance.now() - from); setLeft(l); if (l <= 0 && !fired) { fired = true; end.current?.(); } };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [until, now]);
  return <span className="tabular-nums" suppressHydrationWarning>{show(left)}</span>;
}
