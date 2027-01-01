"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useE } from "@/i18n/etincelle-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Artisan, Objet, Poutres, TEAMS } from "./art";
import { VIGNETTE } from "./dessins";

/** Autour du feu : qui est là, dans quel atelier, et le code à donner. */
export function Lobby({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const t = useE(), l = t.lobby, [copied, setCopied] = useState(false), sides = v.teams ? [0, 1] : [null];
  return (
    <section aria-live="polite">
      <div className="grid items-center gap-x-8 gap-y-5 sm:grid-cols-[13rem_1fr_auto]">
        <span className="e-cadre max-sm:hidden"><Art svg={VIGNETTE[v.mode] ?? ""} /></span>
        <div><h1 className="text-4xl sm:text-5xl">{v.modeName}</h1><p className="mt-2 text-lg leading-snug">{t.modes[v.mode]?.brief}</p></div>
        {v.until ? <p className="leading-none sm:text-right"><span className="block font-bold">{l.starts}</span><span className="e-titre text-6xl"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p>
          : v.code ? <div className="e-dalle px-6 py-4 text-center [--fond:#f3cf3c]"><p className="font-bold">{l.code}</p><p className="e-titre text-4xl tracking-[0.14em] select-all" data-code>{v.code}</p><button type="button" className="e-lien" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button></div> : null}
      </div>
      <div className="mt-8 flex items-end justify-center gap-3"><Objet k="foyer" className="w-24" /><div className="pb-3"><p className="e-titre text-2xl">{l.title}</p><p className="font-bold">{l.count(v.seats.length)}</p></div></div>
      <div className={cn("mt-2 grid gap-6 border-t-[6px] border-[#8a4f2c] pt-5", v.teams ? "sm:grid-cols-2" : "")}>
        {sides.map((s) => (
          <div key={String(s)}>
            {s === null ? null : <h2 className="mb-3 border-l-[10px] pl-3 text-2xl" style={{ borderColor: TEAMS[s] }}>{l.team[s]}</h2>}
            <ul className="flex flex-wrap justify-center gap-x-3 gap-y-4">{v.seats.filter((x) => s === null || x.team === s).map((x) => <li key={x.i} className="e-pose w-20 text-center"><Artisan look={x.look} team={v.teams ? x.team : undefined} /><span className={cn("mt-1 block px-1 text-sm leading-tight font-bold", x.me && "bg-encre text-craie-jaune")}>{x.me ? l.you : x.short}</span></li>)}</ul>
          </div>
        ))}
      </div>
      <p className="mt-5 text-center text-sm">{t.prep.fill}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
        {v.host && !v.until ? <button type="button" className="e-plaque grand" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="e-plaque pierre" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="e-lien px-3" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** Tison, 3, 2, 1 : la forge s'allume, chacun prend sa place. */
export function Depart({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const t = useE(), a = useAmbiance(), [i, setI] = useState(0), n = t.count.length;
  useEffect(() => { if (i >= n) { onDone(); return; } a.play(i === n - 1 ? "cloche" : "compte"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1100 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 8), word = t.count[Math.min(i, n - 1)]!;
  return (
    <div className="e-sombre fixed inset-0 z-40 flex flex-col items-center justify-end overflow-hidden bg-[#20242d] px-4 text-center text-[#f1f4ea]" onClick={onDone}>
      <div aria-hidden className="e-braise absolute inset-x-0 bottom-0 h-3/4" style={{ background: "radial-gradient(ellipse at 50% 100%, #c9622a 0 24%, #8a3d17 24% 44%, #4b2415 44% 62%, transparent 62%)" }} />
      <p className="relative mt-auto text-2xl font-bold">{v.modeName}</p>
      <p key={i} className="e-frappe relative mt-3 flex min-h-[7rem] items-center justify-center text-[clamp(3rem,15vw,6.5rem)]" aria-live="assertive"><Poutres ink="soufre" className="justify-center">{word}</Poutres></p>
      <ul className="relative mt-auto flex max-w-2xl items-end justify-center gap-2 pb-6">{show.map((x, k) => <li key={x.i} className={cn("e-pose w-16 sm:w-24", k > 4 && "max-sm:hidden")} style={{ animationDelay: `${k * 70}ms` }}><Artisan look={x.look} tool={(["marteau", "pioche", "souffleur", "sac", "fiole", "cle"] as const)[k % 6]} team={v.teams ? x.team : undefined} /><span className={cn("block truncate text-xs font-bold", x.me && "bg-[#f3cf3c] text-encre")}>{x.me ? t.play.you : x.short}</span></li>)}</ul>
    </div>
  );
}
