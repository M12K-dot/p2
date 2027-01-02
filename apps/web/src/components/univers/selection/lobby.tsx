"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Bust, COLORS, Emblem, FLUO, LIME, Led, Mots } from "./art";
import { useS } from "./text";

/** Le tunnel : qui est là, dans quelle chasuble, et le code à donner. */
export function Lobby({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const t = useS(), l = t.lobby, [copied, setCopied] = useState(false), sides = v.teams ? [0, 1] : [null];
  return (
    <section className="space-y-7" aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <Emblem mode={v.mode} className="w-28 shrink-0 max-sm:w-20" />
        <div className="min-w-60 flex-1"><p className="font-bold text-craie-jaune">{l.title}</p><h1 className="mt-1 text-4xl sm:text-5xl">{v.modeName}</h1><p className="mt-2">{l.count(v.seats.length)}. {t.prep.fill}</p></div>
        {v.until ? <p className="text-right leading-none"><span className="block font-bold">{l.starts}</span><span className="large text-6xl text-craie-jaune tabular-nums"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p> : null}
      </div>
      {v.code ? <div className="papier-chaux flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4"><p className="font-bold">{l.code}</p><p className="large text-4xl tracking-[0.14em] select-all" data-code>{v.code}</p><button type="button" className="lien" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button></div> : null}
      <div className={cn("grid gap-6", v.teams ? "sm:grid-cols-2" : "")}>
        {sides.map((s) => (
          <div key={String(s)}>
            {s === null ? null : <h2 className="mb-3 border-b-4 pb-1 text-2xl" style={{ borderColor: s ? COLORS.ciel : COLORS.citron }}>{l.team[s]}</h2>}
            <ul className="flex flex-wrap gap-x-3 gap-y-4">{v.seats.filter((x) => s === null || x.team === s).map((x, k) => <li key={x.i} className="entre w-20 text-center" style={{ animationDelay: `${Math.min(k, 10) * 50}ms` }}><Bust look={x.look} team={x.team} ring={x.me ? COLORS.citron : undefined} /><span className={cn("mt-1 inline-block rounded-full px-2 text-sm leading-snug font-bold", x.me ? "bg-[var(--citron)] text-encre" : "")}>{x.me ? l.you : x.short}</span></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-5 pl-1.5">
        {v.host && !v.until ? <button type="button" className="depart !min-h-14 !text-xl" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="depart chaux" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="lien" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** Les projecteurs s'allument, les joueurs entrent en ligne, puis le compte à rebours. */
export function Kickoff({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const t = useS(), a = useAmbiance(), [i, setI] = useState(0), word = t.count[Math.min(i, t.count.length - 1)]!;
  useEffect(() => { if (i >= t.count.length) { onDone(); return; } a.play(i === t.count.length - 1 ? "sifflet" : "compte"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1100 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 8);
  return (
    <div className="compte fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[var(--terre)] px-4 text-center" onClick={onDone}>
      <div aria-hidden className="absolute top-1/2 left-1/2 size-[150vmax] -translate-1/2 rounded-full" style={{ background: "repeating-radial-gradient(circle, #96300f 0 3.2vmax, #b93d17 3.2vmax 6.4vmax, #f7f5ef 6.4vmax 6.8vmax, #b93d17 6.8vmax 10vmax)" }} />
      <p className="relative rounded-2xl bg-[var(--nuit)] px-6 py-5 text-[clamp(1.5rem,6.5vw,3.2rem)]"><Mots colors={LIME} className="justify-center">{v.modeName}</Mots></p>
      <ul className="relative mt-6 flex max-w-2xl flex-wrap justify-center gap-3">{show.map((x, k) => <li key={x.i} className="entre w-16 sm:w-20" style={{ animationDelay: `${k * 70}ms` }}><Bust look={x.look} team={x.team} ring={x.me ? COLORS.citron : undefined} /><span className={cn("mt-1 inline-block rounded-full px-2 text-xs font-bold", x.me ? "bg-[var(--citron)] text-encre" : "bg-[var(--nuit)]")}>{x.me ? t.play.you : x.short}</span></li>)}</ul>
      <div key={i} className="gong relative mt-7 text-[clamp(3rem,16vw,7rem)]" aria-live="assertive">{/^\d$/.test(word) ? <Led className="w-24 sm:w-32">{word}</Led> : <span className="inline-block rounded-2xl bg-[var(--nuit)] px-6 py-4 text-[0.55em]"><Mots colors={FLUO} className="justify-center">{word}</Mots></span>}</div>
    </div>
  );
}
