"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, ECOLE, Eleve, Portail, sceauSvg } from "./art";

/** Sous le fromager, avant de partir : qui est là, dans quelle école, et le code à donner. */
export function Lobby({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const t = useA(), l = t.lobby, [copied, setCopied] = useState(false), sides = v.teams ? [0, 1] : [null];
  return (
    <section className="space-y-7" aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <span className="portail w-36 shrink-0 sm:w-44"><Portail mode={v.mode} stars={0} /></span>
        <div className="min-w-60 flex-1"><h1 className="text-[clamp(2rem,8vw,3.4rem)]">{v.modeName}</h1><p className="mt-2 text-lg">{l.title}, {l.count(v.seats.length)}</p><p className="doux mt-1 text-sm">{t.prep.fill}</p></div>
        {v.until ? <p className="grid size-32 shrink-0 place-items-center rounded-full text-center shadow-[inset_0_0_0_2px_var(--aube)]"><span><span className="doux block text-sm">{l.starts}</span><span className="ample text-4xl tabular-nums"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></span></p> : null}
      </div>
      {v.code ? <div className="voile flex flex-wrap items-center gap-x-6 gap-y-1 px-6 py-4"><p className="doux">{l.code}</p><p className="ample text-4xl tracking-[0.14em] select-all" data-code>{v.code}</p><button type="button" className="lien" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button></div> : null}
      <div className={cn("grid gap-7", v.teams ? "sm:grid-cols-2" : "")}>
        {sides.map((s) => (
          <div key={String(s)}>
            {s === null ? null : <h2 className="mb-3 flex items-center gap-3 text-2xl"><i aria-hidden className="block h-7 w-2 rounded-full" style={{ background: ECOLE[s as 0 | 1] }} />{t.schoolsLong[s]}</h2>}
            <ul className="flex flex-wrap gap-x-4 gap-y-4">{v.seats.filter((x) => s === null || x.team === s).map((x, i) => <li key={x.i} className="leve w-20 text-center text-sm leading-tight" style={{ animationDelay: `${Math.min(i, 10) * 50}ms` }}><span className={cn("mb-1.5 block overflow-hidden rounded-full bg-[var(--sarcelle)] px-1.5 pt-2", x.me && "shadow-[0_0_0_2.5px_var(--citron)]")}><Eleve look={x.look} team={v.teams ? x.team : undefined} className="aspect-square overflow-hidden" /></span>{x.me ? l.you : x.short}</li>)}</ul>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {v.host && !v.until ? <button type="button" className="galet !min-h-14 !text-xl" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p>{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="galet creux" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="lien px-3" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** L'appel, juste avant la première manche : les élèves autour du cercle, et les cinq sceaux qui s'allument un à un. */
export function Appel({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const t = useA(), a = useAmbiance(), [i, setI] = useState(0), n = t.count.length;
  useEffect(() => { if (i >= n) { onDone(); return; } a.play(i === n - 1 ? "gong" : "compte"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1100 : 580); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 8);
  return (
    <div className="compte ouvre fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#2c7a72,#0b2a2c_52%,#061a1d)] px-4 text-center" onClick={onDone}>
      <div className="relative size-[min(86vw,58vh)]">
        {[0, 1, 2, 3, 4].map((k) => { const r = ((-90 + k * 72) * Math.PI) / 180; return <Art key={k} svg={sceauSvg(k, i >= k)} className={cn("absolute w-[23%] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300", i >= k ? "" : "opacity-35")} style={{ left: `${50 + Math.cos(r) * 39}%`, top: `${50 + Math.sin(r) * 39}%` }} />; })}
        <div className="absolute inset-[18%] grid place-content-center"><p className="ample text-[clamp(1.3rem,5.5vw,2.3rem)]">{v.modeName}</p><p key={i} className="pose ample mt-3 text-[clamp(2rem,9vw,4rem)] text-[var(--citron)]" aria-live="assertive">{t.count[Math.min(i, n - 1)]}</p></div>
      </div>
      <ul className="mt-5 flex max-w-2xl flex-wrap justify-center gap-x-3 gap-y-2">{show.map((x, k) => <li key={x.i} className="leve w-[4.2rem] text-xs" style={{ animationDelay: `${k * 60}ms` }}><Eleve look={x.look} team={v.teams ? x.team : undefined} className="mx-auto w-14" /><span className={x.me ? "font-semibold text-[var(--citron)]" : ""}>{x.me ? t.play.you : x.short}</span></li>)}</ul>
    </div>
  );
}
