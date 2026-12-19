"use client";

import { useEffect, useRef, useState } from "react";
import { describe, mountGame, type GameHandle, type VisualEvent, type VisualState } from "@p2/game";

/**
 * Le plateau Phaser. Il ne décide de rien : il dessine l'état que le serveur
 * a arbitré. Phaser n'est téléchargé qu'ici (import dynamique).
 * Le même état est lu à voix haute par les lecteurs d'écran (zone polie).
 */
export function GameStage({ state, event }: { state: VisualState; event: { id: number; e: VisualEvent } | null }) {
  const host = useRef<HTMLDivElement>(null);
  const handle = useRef<GameHandle | null>(null);
  const first = useRef(state);
  const lastEvent = useRef<number | null>(event?.id ?? null);
  const [mode, setMode] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let alive = true;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    mountGame(host.current!, first.current, { reducedMotion: reduced })
      .then((h) => {
        if (!alive) { h.destroy(); return; }
        handle.current = h;
        setMode("ready");
      })
      .catch((err) => { console.error(err); if (alive) setMode("failed"); });
    return () => { alive = false; handle.current?.destroy(); handle.current = null; };
  }, []);

  useEffect(() => {
    const h = handle.current;
    if (!h) { first.current = state; return; }
    const fresh = event && event.id !== lastEvent.current ? event.e : undefined;
    if (event) lastEvent.current = event.id;
    h.update(state, fresh);
  }, [state, event, mode]);

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-ndop-900 shadow-[var(--shadow-relief)]">
      <div ref={host} className="aspect-[720/320] w-full [&>canvas]:block [&>canvas]:!h-full [&>canvas]:!w-full" aria-hidden />
      {mode !== "ready" ? (
        <div className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-white/80">
          {mode === "loading" ? "Préparation du plateau…" : "Le plateau animé ne peut pas s'afficher sur cet appareil. La partie fonctionne quand même : tout se joue ci-dessous."}
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite">{describe(state)}</p>
    </div>
  );
}
