"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useE } from "@/i18n/ecole-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Sceau, Visage, Yeux, vignette } from "./art";
import { pl, regleDe, varianteDe } from "./narration";

/** Le code d'une partie, à donner. */
export function Code({ code, note }: { code: string; note?: string }) {
  const l = useE().lobby, [copied, setCopied] = useState(false);
  return <div className="feuillet px-5 py-3 text-center"><p className="font-bold">{l.code}</p><p className="mono text-3xl font-bold tracking-[0.14em] select-all" data-code>{code}</p><button type="button" className="lien" onClick={() => { void navigator.clipboard?.writeText(code).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button>{note ? <p className="max-w-56 text-sm leading-snug">{note}</p> : null}</div>;
}
/** La salle d'attente : qui est là, dans quel camp, avec quelles règles, et le code à donner. */
export function Lobby({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const t = useE(), l = t.lobby, sides = v.teams ? [0, 1] : [null], tune = Object.entries(v.tuned), [vn, vd] = varianteDe(t, v.mode, v.variant);
  return (
    <section className="space-y-7" aria-live="polite">
      <div className="flex flex-wrap items-start gap-x-7 gap-y-4">
        <Art svg={vignette(v.mode, 120, 120)} className="w-28 shrink-0 sm:w-36" />
        <div className="min-w-60 flex-1"><h1 className="text-3xl sm:text-5xl">{v.modeName}</h1><p className="mt-2 text-lg font-bold">{l.attente}. {pl(t, l.count, v.seats.length)}</p><p className="text-sm">{t.prep.fill}</p></div>
        {v.code ? <Code code={v.code} note={v.watchable ? l.codeNote : undefined} /> : null}
        {v.until ? <p className="text-right leading-none"><span className="block font-bold">{l.starts}</span><span className="titre text-5xl"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p> : null}
      </div>
      <div className={cn("grid gap-6", v.teams ? "sm:grid-cols-2" : "")}>
        {sides.map((s) => (
          <div key={String(s)}>{s === null ? null : <h2 className="mb-3 border-b-4 pb-1 text-xl" style={{ borderColor: s ? "#8a1c45" : "#1d5a4c" }}>{t.mots[`camp-${s}`]}</h2>}
            <ul className="flex flex-wrap gap-x-4 gap-y-4">{v.seats.filter((x) => s === null || x.team === s).map((x) => <li key={x.i} className="pose w-20 text-center"><Visage look={x.look} camp={v.teams ? x.team : undefined} /><span className={cn("mt-1 block px-1 text-sm leading-tight font-bold", x.me && "bg-[var(--vert)] text-[#f3f8f3]")}>{x.me ? l.you : x.short}</span></li>)}</ul></div>
        ))}
      </div>
      {tune.length || v.variant !== "classique" ? <div className="feuillet max-w-xl px-5 py-3"><p className="font-bold">{l.regles}{t.colon}{vn}</p><p className="text-sm">{vd}</p>{tune.length ? <ul className="mt-1 text-sm">{tune.map(([k, n]) => <li key={k}>{regleDe(t, v.mode, k)}{t.colon}<b>{n}</b></li>)}</ul> : null}</div> : null}
      <div className="flex flex-wrap items-center gap-3">
        {v.host && !v.until ? <button type="button" className="plaque prune !min-h-14 !text-xl" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="plaque pale" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="lien px-2" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}
/** L'ouverture : les joueurs se toisent, le sceau tombe, on joue. */
export function Ouverture({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const t = useE(), a = useAmbiance(), [i, setI] = useState(0), show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6), last = t.compte.length - 1;
  useEffect(() => { if (i > last) { onDone(); return; } a.play(i === last ? "sceau" : i ? "compte" : "souffle"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1200 : 560); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="laque fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden px-4 text-center" onClick={onDone}>
      <h2 className="text-3xl sm:text-5xl">{v.modeName}</h2>
      <div className="mt-6 grid w-full max-w-3xl gap-1.5 sm:grid-cols-2">{show.map((x, k) => <div key={x.i} className="rideau" style={{ animationDelay: `${k * 90}ms` }}><Yeux look={x.look} humeur={k % 3 === 1 ? "dur" : "calme"} className="[&>svg]:max-h-[11vh] [&>svg]:object-cover" /><p className={cn("text-sm font-bold", x.me && "text-[var(--or)]")}>{x.me ? t.play.you : x.short}</p></div>)}</div>
      <p key={i} className="titre mt-6 flex h-24 items-center text-6xl text-[var(--or)]" aria-live="assertive">{i >= last ? <><Sceau className="estampe w-24" /><span className="sr-only">{t.compte[last]}</span></> : <span className="pose">{t.compte[i]}</span>}</p>
    </div>
  );
}
