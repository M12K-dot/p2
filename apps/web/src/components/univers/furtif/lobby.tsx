"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useU } from "@/i18n/univers-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Agent, Art, Lettres, VIGNETTE } from "./art";

/** La salle de rassemblement : qui est là, dans quel camp, et le code à donner. */
export function Lobby({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const t = useU().f, l = t.lobby, [copied, setCopied] = useState(false), sides = v.teams ? [0, 1] : [null];
  return (
    <section className="space-y-6" aria-live="polite">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <Art svg={VIGNETTE[v.mode] ?? ""} className="w-40 shrink-0 max-sm:w-28" />
        <div className="min-w-60 flex-1"><h1 className="text-5xl sm:text-6xl">{v.modeName}</h1><p className="mt-1 text-lg font-bold">{l.title}. {l.count(v.seats.length)}</p><p className="text-sm">{t.prep.fill}</p></div>
        {v.code ? <div className="feuille px-5 py-3 text-center"><p className="font-bold">{l.code}</p><p className="machine text-4xl tracking-[0.12em] select-all" data-code>{v.code}</p><button type="button" className="min-h-11 font-bold underline decoration-2 underline-offset-4" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button></div> : null}
        {v.until ? <p className="text-right leading-none"><span className="block font-bold">{l.starts}</span><span className="affiche text-6xl"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p> : null}
      </div>
      <div className={cn("grid gap-6", v.teams ? "sm:grid-cols-2" : "")}>
        {sides.map((s) => (
          <div key={String(s)}>
            {s === null ? null : <h2 className="mb-2 border-b-8 pb-1 text-3xl" style={{ borderColor: s ? "#0f7f68" : "#e4361f" }}>{l.team[s]}</h2>}
            <ul className="flex flex-wrap gap-x-3 gap-y-4">{v.seats.filter((x) => s === null || x.team === s).map((x) => <li key={x.i} className="tombe w-24 text-center"><Agent look={x.look} team={v.teams ? x.team : undefined} /><span className={cn("block px-1 text-sm leading-tight font-bold", x.me ? "bg-encre text-craie-jaune" : "")}>{x.me ? l.you : x.short}</span></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {v.host && !v.until ? <button type="button" className="ticket !min-h-14 !text-2xl" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="ticket papier" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="min-h-11 px-3 font-bold underline decoration-2 underline-offset-4" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** Présentation des agents et compte à rebours, juste avant la première manche. */
export function Countdown321({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const t = useU().f, a = useAmbiance(), [i, setI] = useState(0);
  useEffect(() => { if (i >= t.count.length) { onDone(); return; } a.play(i === t.count.length - 1 ? "cloche" : "compte"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1100 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 8);
  return (
    <div className="iris fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[var(--rouge)] px-4 text-center" onClick={onDone}>
      <div className="tourne absolute size-[220vmax] opacity-30" style={{ background: "repeating-conic-gradient(#ffc61a 0 9deg, transparent 9deg 18deg)" }} aria-hidden />
      <p className="relative text-[clamp(1.8rem,8vw,4rem)]"><Lettres>{v.modeName}</Lettres></p>
      <ul className="relative mt-6 flex max-w-2xl flex-wrap justify-center gap-2">{show.map((x, k) => <li key={x.i} className="tombe w-[4.6rem] sm:w-24" style={{ animationDelay: `${k * 70}ms` }}><Agent look={x.look} team={v.teams ? x.team : undefined} /><span className={cn("block text-xs font-bold", x.me ? "bg-encre text-craie-jaune" : "bg-[#fff8e8] text-encre")}>{x.me ? t.play.you : x.short}</span></li>)}</ul>
      <p key={i} className="frappe affiche relative mt-6 text-8xl text-[#fff8e8] sm:text-9xl" aria-live="assertive">{t.count[Math.min(i, t.count.length - 1)]}</p>
    </div>
  );
}
