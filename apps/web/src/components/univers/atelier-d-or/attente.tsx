"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useA } from "@/i18n/atelier-client";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Artisan, Enseigne, Vue } from "./art";

/** L'attente devant le four : qui est là, et le code à donner. */
export function Attente({ v, busy, onStart, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onLeave: () => void; onEnd: () => void }) {
  const t = useA(), l = t.lobby, [copied, setCopied] = useState(false);
  return (
    <section aria-live="polite">
      <div className="grid gap-5 sm:grid-cols-[17rem_1fr] sm:items-center"><Vue mode={v.mode} className="max-sm:max-w-64" /><div><h1><Enseigne wide={640} className="[&>svg]:max-h-40">{v.modeName}</Enseigne></h1><p className="filigrane mt-3 text-2xl">{l.title}</p><p>{l.count(v.seats.length)}. {t.prep.fill}</p></div></div>
      {v.code || v.until ? <div className="plaquette mt-6 flex flex-wrap items-center gap-x-10 gap-y-2 px-5 py-4">
        {v.code ? <p><span className="block font-bold">{l.code}</span><span className="filigrane text-5xl tracking-[0.08em] select-all" data-code>{v.code}</span></p> : null}
        {v.code ? <button type="button" className="petale nacre petit" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button> : null}
        {v.until ? <p className="ml-auto text-right"><span className="block font-bold">{l.starts}</span><span className="filigrane text-6xl tabular-nums"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p> : null}
      </div> : null}
      <ul className="mt-7 flex flex-wrap items-end gap-x-2 border-b-[6px] border-[var(--terre)] px-2">{v.seats.map((x, k) => <li key={x.i} className="eclot w-20 text-center sm:w-24" style={{ animationDelay: `${Math.min(k, 12) * 60}ms` }}><Artisan look={x.look} /><span className="block truncate bg-[var(--terre)] px-1 py-1 text-sm font-bold text-[var(--nuit)]">{x.me ? t.play.you : x.short}</span></li>)}</ul>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        {v.host && !v.until ? <button type="button" data-partir className="petale !min-h-14 !text-xl" disabled={busy} aria-busy={busy} onClick={onStart}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.me === null ? null : <button type="button" className="lien" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** Le départ : l'éventail s'ouvre, puis trois coups de marteau. */
export function Depart({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const t = useA(), a = useAmbiance(), [i, setI] = useState(0), last = t.count.length - 1;
  useEffect(() => { if (i > last) { onDone(); return; } a.play(i === last ? "or" : i ? "compte" : "tourne"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1300 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 5);
  return (
    <div className="eventail deplie !z-50 grid place-items-center overflow-hidden px-4 text-center" data-depart onClick={onDone}>
      <div className="plaquette eclot w-full max-w-md px-5 pt-5"><p className="filigrane text-[clamp(1.6rem,7vw,2.6rem)]">{v.modeName}</p>
        <p key={i} className="orf-frappe filigrane my-2 text-6xl text-[var(--vermillon)] sm:text-7xl" aria-live="assertive">{t.count[Math.min(i, last)]}</p>
        <ul className="flex justify-center">{show.map((x) => <li key={x.i} className="-mx-1 w-16 sm:w-20"><Artisan look={x.look} humeur="joie" /></li>)}</ul></div>
    </div>
  );
}
