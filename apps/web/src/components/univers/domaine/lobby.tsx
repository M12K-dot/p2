"use client";
import { useEffect, useState } from "react";
import { vignette } from "@p2/game/src/domaine/vignettes";
import { Countdown } from "@/components/arena/countdown";
import { useD } from "@/i18n/domaine-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Pion, Veilleur, cover } from "./art";

/** Le salon, avant de sortir : qui est là, et le code à donner. */
export function Lobby({ v, busy, onStart, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onLeave: () => void; onEnd: () => void }) {
  const t = useD(), l = t.lobby, [copied, setCopied] = useState(false);
  return (
    <section aria-live="polite">
      <div className="grid items-center gap-x-8 gap-y-5 sm:grid-cols-[15rem_1fr]">
        <Art svg={cover(vignette(v.mode))} className="h-44 overflow-hidden rounded-lg sm:h-46 [&>svg]:!h-full" />
        <div><h1 className="text-5xl sm:text-6xl">{v.modeName}</h1><p className="mt-3 max-w-prose text-lg leading-snug">{t.modes[v.mode]?.brief}</p></div>
      </div>
      <div className="d-feuille mt-8 px-5 pt-6 pb-7 sm:px-8 [--fond:#fbe7d6] [--flanc:#e6cbb7] [--pli:#f0cdb4]">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pr-6">
          <div><h2 className="text-3xl">{l.title}</h2><p className="mt-1 font-bold">{l.count(v.seats.length)}</p></div>
          {v.until ? <p className="leading-none sm:text-right"><span className="block font-bold">{l.starts}</span><span className="d-titre text-7xl"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p>
            : v.code ? <div><p className="font-bold">{l.code}</p><p className="flex items-center gap-4"><span className="d-titre text-5xl tracking-[0.1em] select-all" data-code>{v.code}</span><button type="button" className="d-lien" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button></p></div> : null}
        </div>
        <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-5">{v.seats.map((x) => <li key={x.i} className="d-tombe w-18 text-center"><Pion look={x.look} className="mx-auto w-16" /><span className={cn("mt-1 inline-block rounded px-1.5 text-sm leading-tight font-bold", x.me && "bg-[#ffc857]")}>{x.me ? l.you : x.short}</span></li>)}</ul>
        <p className="mt-5 text-sm">{t.prep.fill}</p>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-5">
        {v.host && !v.until ? <button type="button" className="d-cle grand" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.me === null ? null : <button type="button" className="d-lien" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** Chut, 3, 2, 1 : la lanterne balaie le jardin, puis s'endort. */
export function Depart({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const t = useD(), a = useAmbiance(), [i, setI] = useState(0), n = t.count.length;
  useEffect(() => { if (i >= n) { onDone(); return; } a.play(i === 0 ? "chuchote" : i === n - 1 ? "grille" : "compte"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1100 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 8), word = t.count[Math.min(i, n - 1)]!, last = i >= n - 1;
  return (
    <div className="d-sombre fixed inset-0 z-40 flex flex-col items-center justify-end overflow-hidden bg-[#2b2358] px-4 text-center text-[#fff6ea]" onClick={onDone}>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/4 bg-[#1f5a63]" />
      <div aria-hidden className="absolute top-[7vh] right-[7vw] w-28 sm:w-40">{last ? null : <span className="d-rayon absolute top-[22%] left-1/2 block h-[95vh] w-[70vw] -translate-x-1/2 bg-[#ffe9a3]/18" style={{ clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} />}<Veilleur shut={last} className="relative" /></div>
      <p className="relative mt-auto text-2xl font-bold">{v.modeName}</p>
      <p key={i} className="d-tombe d-titre relative mt-2 flex min-h-[8rem] items-center justify-center text-[clamp(4.5rem,22vw,9rem)]" aria-live="assertive">{word}</p>
      <ul className="relative mt-auto flex max-w-2xl items-end justify-center gap-2 pb-7">{show.map((x, k) => <li key={x.i} className={cn("d-monte w-16 sm:w-22", k > 4 && "max-sm:hidden")} style={{ animationDelay: `${k * 70}ms` }}><Pion look={x.look} lamp={k % 3 === 0} /><span className={cn("block truncate text-xs font-bold", x.me && "rounded bg-[#ffc857] text-encre")}>{x.me ? t.play.you : x.short}</span></li>)}</ul>
    </div>
  );
}
