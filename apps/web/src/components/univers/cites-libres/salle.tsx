"use client";
import { useEffect, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { useC } from "@/i18n/cites-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Joueur, Signe, VUES } from "./art";

/** La salle d'attente : les habitants arrivent sur le pont, et le code s'affiche en grand. */
export function Salle({ v, busy, onStart, onSwitch, onLeave, onEnd }: { v: MatchView; busy: boolean; onStart: () => void; onSwitch: () => void; onLeave: () => void; onEnd: () => void }) {
  const p = useC(), l = p.lobby, [copied, setCopied] = useState(false), sides = v.teams ? [0, 1] : [null];
  return (
    <section aria-live="polite">
      <div className="grid gap-5 sm:grid-cols-[16rem_1fr] sm:items-center">
        <Art svg={VUES[v.mode] ?? ""} className="bloc surgit overflow-hidden max-sm:max-w-60" />
        <div><h1 className="decoupe encre text-4xl sm:text-6xl">{v.modeName}</h1><p className="titre mt-3 text-xl">{l.title}</p><p>{l.count(v.seats.length)}. {p.prep.fill}</p></div>
      </div>
      {v.code || v.until ? <div className="bloc mt-7 flex flex-wrap items-center gap-x-10 gap-y-2 px-6 py-4">
        {v.code ? <p><span className="block font-bold">{l.code}</span><span className="titre text-5xl tracking-[0.08em] select-all" data-code>{v.code}</span></p> : null}
        {v.code ? <button type="button" className="lien" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopied(true), () => {}); }}>{copied ? l.copied : l.copy}</button> : null}
        {v.until ? <p className="ml-auto text-right"><span className="block font-bold">{l.starts}</span><span className="titre text-6xl tabular-nums"><Countdown until={v.until} now={v.now} onEnd={onEnd} /></span></p> : null}
      </div> : null}
      <div className={cn("mt-8 grid gap-6", v.teams ? "sm:grid-cols-2" : "")}>{sides.map((s) => <div key={String(s)}>{s === null ? null : <h2 className="mb-2 flex items-center gap-2 text-2xl"><Signe n={s ? "cerfvolant" : "bouclier"} c={s ? "#c98a1c" : "#d8502f"} className="w-8" />{p.sides[s]}</h2>}
        <ul className="flex flex-wrap items-end gap-3">{v.seats.filter((x) => s === null || x.team === s).map((x, k) => <li key={x.i} className="surgit w-[5.4rem] text-center" style={{ animationDelay: `${k * 70}ms` }}><Joueur look={x.look} camp={v.teams ? x.team : undefined} /><span className={cn("mt-1 block truncate px-2 py-0.5 text-sm font-bold", x.me ? "bg-[var(--or)]" : "bg-[var(--creme)]")}>{x.me ? l.you : x.short}</span></li>)}</ul></div>)}</div>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        {v.host && !v.until ? <button type="button" className="planche !min-h-14 !text-xl" onClick={onStart} disabled={busy}>{l.go}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.teacher : l.waitHost}</p>}
        {v.teams && v.split === "libre" && v.me !== null ? <button type="button" className="planche indigo" onClick={onSwitch} disabled={busy}>{l.change}</button> : null}
        {v.me === null ? null : <button type="button" className="lien" onClick={onLeave}>{l.leave}</button>}
      </div>
    </section>
  );
}

/** Le départ : le pont s'abaisse, on compte trois, puis c'est à toi. */
export function Depart({ v, onDone }: { v: MatchView; onDone: () => void }) {
  const p = useC(), a = useAmbiance(), [i, setI] = useState(0), last = p.count.length - 1;
  useEffect(() => { if (i > last) { onDone(); return; } a.play(i === 0 ? "porte" : i === last ? "cloche" : "bois"); const id = setTimeout(() => setI(i + 1), i === 0 ? 1250 : 620); return () => clearTimeout(id); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6);
  return (
    <div className="cites !min-h-0 fixed inset-0 z-50 grid place-items-center overflow-hidden px-4 text-center" onClick={onDone}>
      <div>
        <p className="decoupe encre text-[clamp(2rem,9vw,4.4rem)]">{v.modeName}</p>
        <ul className="mt-4 flex justify-center">{show.map((x) => <li key={x.i} className="-mx-1 w-20 sm:w-28"><Joueur look={x.look} camp={v.teams ? x.team : undefined} /></li>)}</ul>
        <div className="mt-4 flex h-16 justify-center gap-2" aria-hidden>{[1, 2, 3].map((k) => <span key={k} className="w-16">{i >= k ? <span className="bloc peche surgit block h-9" /> : null}</span>)}</div>
        <p key={i} className="titre surgit mt-3 text-5xl sm:text-7xl" aria-live="assertive">{p.count[Math.min(i, last)]}</p>
      </div>
    </div>
  );
}
