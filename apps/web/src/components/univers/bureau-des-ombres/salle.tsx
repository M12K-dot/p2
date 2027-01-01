"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useB } from "@/i18n/bureau-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Detective, VIEW } from "./art";

/** La salle d'attente : une ligne de silhouettes devant la vitre, et le code de l'affaire. */
export function Salle({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const b = useB(), l = b.lobby, [copied, setCopied] = useState(false), sides = v.teams ? [0, 1] : [null];
  return (
    <section aria-live="polite">
      <div className="grid gap-5 sm:grid-cols-[15rem_1fr] sm:items-end">
        <Art svg={VIEW[v.mode] ?? ""} className="ouvre max-sm:max-w-56" />
        <div><h1 className="text-4xl sm:text-6xl"><span className="store">{v.modeName}</span></h1><p className="mt-2 text-xl font-bold">{l.title}</p><p>{l.count(v.seats.length)}. {b.prep.fill}</p></div>
      </div>
      {v.code || v.until ? <div className="papier mt-6 flex flex-wrap items-center gap-x-10 gap-y-2 px-5 py-4">
        {v.code ? <p><span className="block font-bold">{l.code}</span><span className="deposition text-5xl tracking-[0.1em] select-all" data-code>{v.code}</span></p> : null}
        {v.code ? <button type="button" className="lien" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button> : null}
        {v.until ? <p className="ml-auto text-right"><span className="block font-bold">{l.starts}</span><span className="plaque text-6xl tabular-nums"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p> : null}
      </div> : null}
      <div className={cn("mt-7 grid gap-6", v.teams ? "sm:grid-cols-2" : "")}>{sides.map((s) => <div key={String(s)}>{s === null ? null : <h2 className="mb-1 text-2xl" style={{ color: s ? "#9fb4e6" : "#ff8a92" }}>{b.agencies[s]}</h2>}
        <ul className="flex flex-wrap items-end gap-x-1 border-b-[6px] border-[var(--noir)] bg-[var(--brume)] px-3 pt-5">{v.seats.filter((x) => s === null || x.team === s).map((x, k) => <li key={x.i} className="pose w-[5.6rem] text-center" style={{ animationDelay: `${k * 60}ms` }}><Detective look={x.look} team={v.teams ? x.team : undefined} /><span className={cn("block truncate px-1 py-0.5 text-sm font-bold", x.me ? "bg-[var(--lampe)] text-[var(--noir)]" : "bg-[var(--noir)]")}>{x.me ? l.you : x.short}</span></li>)}</ul></div>)}</div>
      <div className="mt-7 flex flex-wrap items-center gap-4">
        {v.host && !v.until ? <button type="button" className="faisceau !min-h-14 !text-xl" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="faisceau encre" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="lien" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** La lampe s'allume : le titre de l'affaire, les détectives présents, puis trois coups. */
export function Lampe({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const b = useB(), a = useAmbiance(), [i, setI] = useState(0), last = b.count.length - 1;
  useEffect(() => { if (i > last) { onDone(); return; } a.play(i === last ? "lampe" : "compte"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1200 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6), r = [16, 26, 36, 46, 90][Math.min(i, 4)]!;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[var(--noir)] px-4 text-center" onClick={onDone}>
      <i aria-hidden className="absolute top-1/2 left-1/2 block size-[200vmax] -translate-1/2 rounded-full transition-[clip-path] duration-500" style={{ background: "var(--lampe)", clipPath: `circle(${r / 2}% at 50% 50%)` }} />
      <div className="relative text-[var(--noir)]">
        <p className="plaque text-[clamp(1.6rem,7vw,3.4rem)]">{v.modeName}</p>
        <ul className="mt-3 flex justify-center">{show.map((x) => <li key={x.i} className="-mx-1.5 w-20 sm:w-28"><Detective look={x.look} team={v.teams ? x.team : undefined} /></li>)}</ul>
        <p key={i} className="pose plaque mt-1 text-6xl sm:text-8xl" aria-live="assertive">{b.count[Math.min(i, last)]}</p>
      </div>
    </div>
  );
}
