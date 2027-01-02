"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useR } from "@/i18n/royaume-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Pion, VIEW, cover } from "./art";

/** L'attente : les pions se posent un par un sur le bord du plateau, et le code de la partie. */
export function Salle({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const r = useR(), l = r.lobby, [copied, setCopied] = useState(false), sides = v.teams ? [0, 1] : [null];
  return (
    <section aria-live="polite">
      <div className="grid gap-5 sm:grid-cols-[15rem_1fr] sm:items-end">
        <Art svg={VIEW[v.mode] ?? ""} className="r-vue max-sm:max-w-56" />
        <div><h1 className="text-4xl sm:text-6xl"><span className="r-enseigne">{v.modeName}</span></h1><p className="mt-2 text-xl font-bold">{l.title}</p><p>{l.count(v.seats.length)}. {r.prep.fill}</p></div>
      </div>
      {v.code || v.until ? <div className="r-bois mt-7 flex flex-wrap items-center gap-x-10 gap-y-2 px-5 py-4">
        {v.code ? <p><span className="block font-bold">{l.code}</span><span className="r-titre text-5xl tracking-[0.08em] select-all" data-code>{v.code}</span></p> : null}
        {v.code ? <button type="button" className="r-lien" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button> : null}
        {v.until ? <p className="ml-auto text-right"><span className="block font-bold">{l.starts}</span><span className="r-titre text-6xl tabular-nums"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p> : null}
      </div> : null}
      <div className={cn("mt-8 grid gap-6", v.teams ? "sm:grid-cols-2" : "")}>{sides.map((s) => <div key={String(s)}>{s === null ? null : <h2 className="mb-1 text-2xl" style={{ color: s ? "var(--brique)" : "var(--lagon)" }}>{r.camps[s]}</h2>}
        <div className="r-damier px-3 pt-5" style={{ "--a": s === 1 ? "var(--mandarine)" : s === 0 ? "var(--lagune)" : "var(--violet)", "--b": "var(--ivoire)", "--pas": "5rem" } as React.CSSProperties}><ul className="flex min-h-36 flex-wrap items-end gap-x-1.5 gap-y-3 pb-3">{v.seats.filter((x) => s === null || x.team === s).map((x, k) => <li key={x.i} className="r-pose w-[5.2rem] text-center" style={{ animationDelay: `${k * 60}ms` }}><Pion look={x.look} team={v.teams ? x.team : undefined} /><span className={cn("mt-0.5 block truncate px-1 py-0.5 text-sm font-bold", x.me ? "bg-[var(--citron)]" : "bg-[var(--encre)] text-[var(--ivoire)]")}>{x.me ? l.you : x.short}</span></li>)}</ul></div></div>)}</div>
      <div className="mt-7 flex flex-wrap items-center gap-4">
        {v.host && !v.until ? <button type="button" className="r-bois r-touche rose grand" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="r-bois r-touche violet" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="r-lien" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** La règle du jeu se lit une dernière fois, puis trois cases s'enfoncent et la partie s'ouvre. */
export function Compte({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const r = useR(), a = useAmbiance(), [i, setI] = useState(0), last = r.count.length - 1;
  useEffect(() => { if (i > last) { onDone(); return; } a.play(i === last ? "porte" : "compte"); const id = setTimeout(() => setI(i + 1), i === 0 ? 2200 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6);
  return (
    <div data-compte="" className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[var(--citron)] px-4 text-center" onClick={onDone}>
      <Art svg={cover(VIEW[v.mode] ?? "")} className="r-ouvre absolute inset-0 opacity-25 [&>svg]:h-full" />
      <div className="relative w-full max-w-xl">
        <p className="r-enseigne text-[clamp(1.9rem,8vw,3.8rem)]" style={{ "--face": "var(--ivoire)", "--cote": "var(--violet)" } as React.CSSProperties}>{v.modeName}</p>
        <ul className="mt-3 flex justify-center">{show.map((x) => <li key={x.i} className="-mx-0.5 w-[4.6rem] sm:w-24"><Pion look={x.look} team={v.teams ? x.team : undefined} /></li>)}</ul>
        <div key={i} className="r-pose r-bois mx-auto mt-4 px-5 py-4" aria-live="assertive"><p className={cn("r-titre", i ? "text-6xl sm:text-7xl" : "text-xl")}>{r.count[Math.min(i, last)]}</p>{i ? null : <p className="mt-1 text-lg leading-snug">{r.modes[v.mode]?.brief}</p>}</div>
      </div>
    </div>
  );
}
