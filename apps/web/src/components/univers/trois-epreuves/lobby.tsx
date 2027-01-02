"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useE } from "@/i18n/trois-epreuves-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Candidat, Ecaille, TRIOS, echarpeDe, image } from "./art";

/** Au pied de la tour : qui est là, dans quelle équipe ou quel camp, et le code à donner. */
export function Lobby({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const t = useE(), l = t.lobby, [copied, setCopied] = useState(false), trio = TRIOS.has(v.mode);
  const groups = trio ? Array.from({ length: Math.ceil(v.seats.length / 3) }, (_, k) => ({ title: l.team(k + 1), seats: v.seats.filter((s) => Math.floor(s.i / 3) === k), free: 3 - v.seats.filter((s) => Math.floor(s.i / 3) === k).length })) : v.teams ? [0, 1].map((k) => ({ title: l.camp[k]!, seats: v.seats.filter((s) => s.team === k), free: 0 })) : [{ title: "", seats: v.seats, free: 0 }];
  return (
    <section aria-live="polite">
      <div className="relative -mx-4 h-44 overflow-hidden border-b-4 border-encre sm:mx-0 sm:h-64 sm:rounded-b-3xl sm:border-x-4">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={image(v.mode)} alt="" className="size-full object-cover sm:object-[50%_92%]" /></div>
      <div className="rouleau relative mx-3 -mt-12 sm:mx-8">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <div className="min-w-56 flex-1"><h1 className="text-5xl sm:text-6xl">{v.modeName}</h1><p className="mt-1 text-lg font-bold">{l.title}. {l.count(v.seats.length)}</p><p className="text-sm">{t.prep.fill}</p></div>
          {v.code ? <div className="tablette px-5 py-2 text-center [--fond:#fffaf0]"><p className="font-bold">{l.code}</p><p className="pinceau text-5xl tracking-[0.1em] select-all" data-code>{v.code}</p><button type="button" className="lien" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button></div> : null}
          {v.until ? <p className="text-right leading-none"><span className="block font-bold">{l.starts}</span><span className="pinceau text-6xl"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p> : null}
        </div>
      </div>
      <div className={cn("mt-7 grid gap-6", groups.length > 1 ? "sm:grid-cols-2" : "")}>
        {groups.map((g, k) => <div key={k}>{g.title ? <h2 className="text-3xl" style={{ borderBottom: `5px solid ${g.seats[0] ? echarpeDe(v, g.seats[0]) : v.teams ? (k ? "#5aa9c4" : "#f08a33") : "#cdbb8f"}` }}>{g.title}</h2> : null}
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-4">{g.seats.map((x) => <li key={x.i} className="leve w-24 text-center"><Candidat look={x.look} echarpe={echarpeDe(v, x)} /><span className={cn("block px-1 text-sm leading-tight font-bold", x.me && "rounded-md bg-[var(--kaki)]")}>{x.me ? l.you : x.short}</span></li>)}{Array.from({ length: g.free }, (_, i) => <li key={`l${i}`} className="grid w-24 place-items-center self-stretch rounded-2xl border-2 border-dashed border-encre-3 px-2 text-center text-sm">{l.free}</li>)}</ul></div>)}
      </div>
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {v.host && !v.until ? <button type="button" className="galet !min-h-14 !text-2xl" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="flex items-center gap-3 font-bold"><Ecaille className="w-16" />{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="galet clair" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="lien px-3" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** Les noms se déroulent, le gong sonne, on part. */
export function Depart({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const t = useE(), a = useAmbiance(), [i, setI] = useState(0);
  useEffect(() => { if (i >= t.count.length) { onDone(); return; } a.play(i === t.count.length - 1 ? "gong" : "tambour"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1200 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const team = Math.floor((v.me ?? 0) / 3), show = TRIOS.has(v.mode) ? v.seats.filter((s) => Math.floor(s.i / 3) === team) : [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6);
  return (
    <div data-compte className="apparait fixed inset-0 z-40 grid place-items-center overflow-hidden bg-[var(--nuit)] px-5" onClick={onDone}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image(v.mode)} alt="" className="derive absolute inset-0 size-full scale-110 object-cover opacity-45" />
      <div className="rouleau deroule relative w-full max-w-lg text-center">
        <p className="pinceau text-[clamp(2.2rem,10vw,4rem)]">{v.modeName}</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-3">{show.map((x) => <li key={x.i} className="w-20 sm:w-24"><Candidat look={x.look} echarpe={echarpeDe(v, x)} /><span className={cn("block text-sm font-bold", x.me && "rounded-md bg-[var(--kaki)]")}>{x.me ? t.play.you : x.short}</span></li>)}</ul>
        <p key={i} className="scelle pinceau mt-3 text-7xl text-[var(--braise)] sm:text-8xl" aria-live="assertive">{t.count[Math.min(i, t.count.length - 1)]}</p>
      </div>
    </div>
  );
}
