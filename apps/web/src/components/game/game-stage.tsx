"use client";

import { useEffect, useRef, useState } from "react";
import { describe, mountGame, type GameHandle, type VisualEvent, type VisualState } from "@p2/game";
import { useT } from "@/i18n/client";
import { Board } from "@/components/figures/board";
import type { FigureName } from "@/components/figures/figures";

/**
 * Le tableau de la partie : la figure de la leçon, et à côté le plateau Phaser.
 * Il ne décide de rien : il dessine l'état que le serveur a arbitré. Phaser
 * n'est téléchargé qu'ici (import dynamique) ; la figure s'affiche sans l'attendre.
 * Le même état est lu à voix haute par les lecteurs d'écran (zone polie).
 */
export function GameStage({ state, event, figure }: { figure: FigureName; state: VisualState; event: { id: number; e: VisualEvent } | null }) {
  const t = useT().games;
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
    <div className="@container">
    <div className="tableau relative flex overflow-hidden">
      <Board name={figure} className="w-[38%] shrink-0 self-center py-1 pl-1 @min-[560px]:w-[32%]" />
      <div ref={host} className="aspect-[236/124] min-w-0 flex-1 @min-[560px]:aspect-[480/168] [&>canvas]:block [&>canvas]:!h-full [&>canvas]:!w-full" aria-hidden />
      {mode !== "ready" ? (
        <div className="absolute inset-y-0 right-0 grid w-[60%] place-items-center p-3 text-center text-sm text-craie-blanche/85">
          {mode === "loading" ? t.stage : t.stageFailed}
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite">{describe(state)}</p>
    </div>
    </div>
  );
}
