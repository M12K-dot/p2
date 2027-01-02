"use client";
import { useEffect, useState } from "react";
import { banniereSix } from "@p2/game/src/six-sur-le-terrain/affiches";
import { Countdown } from "@/components/arena/countdown";
import { useSix } from "@/i18n/six-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { Sons, useAmbiance } from "./ambiance";
import { Ecusson, Image, Portrait } from "./art";

/** Avant le match : ceux qui sont là, en maillot, et le code à donner. */
export function Vestiaire({ v, occupe, lance, quitte, fin }: { v: MatchView; occupe: boolean; lance: () => void; quitte: () => void; fin: () => void }) {
  const g = useSix(), l = g.salle, [copie, setCopie] = useState(false);
  return (
    <section aria-live="polite">
      <div className="flex items-center justify-between pt-2"><p className="font-bold">{l.titre}</p><Sons /></div>
      <Image svg={banniereSix(v.mode, v.seats.map((s) => s.look))} plein className="h-44 border-[3px] border-[var(--encre)] sm:h-80" />
      <div className="mt-6 grid gap-x-12 gap-y-6 md:grid-cols-[1fr_auto] md:items-start">
        <div><h1 className="titre text-[clamp(2.1rem,8.500vw,4rem)]">{v.modeName}</h1><p className="mt-3">{l.present(v.seats.length)}. {g.prep.places}</p></div>
        {v.code || v.until ? <div className="panneau px-5 py-4">
          {v.code ? <p><span className="block font-bold">{l.code}</span><span className="score block pt-1 text-6xl tracking-[0.1em] select-all" data-code>{v.code}</span></p> : null}
          {v.code ? <button type="button" className="lien-h" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopie(true), () => {}); }}>{copie ? l.copie : l.copier}</button> : null}
          {v.until ? <p><span className="block font-bold">{l.dans}</span><span className="score block pt-1 text-6xl"><Countdown until={v.until} now={v.now} onEnd={fin} /></span></p> : null}
        </div> : null}
      </div>
      <ul className="mt-7 grid grid-cols-[repeat(auto-fill,minmax(4.800rem,1fr))] gap-x-3 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(6.500rem,1fr))]">{v.seats.map((s, k) => <li key={s.i} className="arrive text-center" style={{ animationDelay: `${Math.min(k, 12) * 60}ms` }}><Portrait look={s.look} moi={s.me} camp={s.team === 1 ? 1 : 0} /><span className="mt-1.5 block truncate text-sm font-bold">{s.me ? l.toi : s.short}</span></li>)}</ul>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        {v.host && !v.until ? <button type="button" className="coup fort !min-h-14 !text-2xl" onClick={lance} disabled={occupe}>{l.partir}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.prof : l.attend}</p>}
        {v.me === null ? null : <button type="button" className="lien-h" onClick={quitte}>{l.quitter}</button>}
      </div>
    </section>
  );
}
/** Le coup d'envoi : deux pans d'encre se rejoignent, le compte claque, on joue. Un toucher passe. */
export function CoupEnvoi({ v, fini }: { v: MatchView; fini: () => void }) {
  const g = useSix(), a = useAmbiance(), [i, setI] = useState(0), dernier = g.compte.length - 1;
  useEffect(() => { if (i > dernier) { fini(); return; } a.play(i === dernier ? "sifflet" : "compte"); const t = setTimeout(() => setI(i + 1), i === 0 ? 1100 : 600); return () => clearTimeout(t); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const moi = v.seats.find((s) => s.me) ?? v.seats[0]!, deux = v.seats.some((s) => s.team !== moi.team), miens = [moi, ...v.seats.filter((s) => s !== moi && s.team === moi.team)], autres = v.seats.filter((s) => s.team !== moi.team);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[var(--cyan)] text-white" onClick={fini}>
      <span aria-hidden className="trame glisse absolute inset-0 [--point:#0079ad]" /><span aria-hidden className="trame glisse absolute inset-0 bg-[var(--magenta)] [--point:#b00f58] [clip-path:polygon(58%_0,100%_0,100%_100%,42%_100%)]" />
      <div className="relative w-full px-4 text-center">
        <p className="bois titre clair mx-auto max-w-4xl text-[clamp(2rem,8vw,4.5rem)] uppercase italic">{v.modeName}</p>
        <div className="my-5 grid h-36 place-items-center sm:h-52" aria-live="assertive">{i ? <p key={i} className={cn("claque score text-9xl sm:text-[13rem]", i === dernier ? "!text-7xl text-[var(--jaune)] sm:!text-9xl" : "")}>{g.compte[Math.min(i, dernier)]}</p> : <div className="claque"><Ecusson mode={v.mode} className="mx-auto w-24 sm:w-36" /><p className="bois mt-1 text-xl">{g.compte[0]}</p></div>}</div>
        <div className="mx-auto flex max-w-5xl justify-between gap-6"><ul className="flex">{miens.slice(0, deux ? 4 : 8).map((x) => <li key={x.i} className="-mr-2 w-11 sm:w-20"><Portrait look={x.look} moi={x.me} /></li>)}</ul>{deux ? <ul className="flex">{autres.slice(0, 4).map((x) => <li key={x.i} className="-ml-2 w-11 sm:w-20"><Portrait look={x.look} camp={1} /></li>)}</ul> : null}</div>
      </div>
    </div>
  );
}
