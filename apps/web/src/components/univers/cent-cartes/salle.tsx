"use client";
import { useEffect, useState } from "react";
import { tala } from "@p2/game/src/cent-cartes/gens";
import { banniere } from "@p2/game/src/cent-cartes/vignettes";
import { Countdown } from "@/components/arena/countdown";
import { useC } from "@/i18n/cent-cartes-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { Sons, useAmbiance } from "./ambiance";
import { Bande, Perlage, Portrait, Titre } from "./art";

/** Sur la bannière tant que personne n'est entré : une partie de classe ouvre vide. */
const LECTEUR = { hair: 1, hairColor: 0, skin: 2, outfit: 0, eyes: 1, mark: 0 };
/** Avant la première lecture : la bannière du mode, les joueurs autour de la natte, et le code à donner. */
export function Salle({ v, occupe, lance, quitte, fin }: { v: MatchView; occupe: boolean; lance: () => void; quitte: () => void; fin: () => void }) {
  const g = useC(), l = g.salle, [copie, setCopie] = useState(false), moi = v.seats.find((s) => s.me) ?? v.seats[0];
  return (
    <section aria-live="polite">
      <div className="flex items-center justify-between pt-2"><p className="font-bold">{l.titre}</p><Sons /></div>
      <Perlage svg={banniere(v.mode, moi?.look ?? LECTEUR)} plein className="arrive h-40 rounded-md sm:h-72" />
      <h1 className="mt-6 text-[clamp(1.700rem,8vw,3.200rem)]"><Titre>{v.modeName}</Titre></h1>
      <p className="mt-3">{l.present(v.seats.length)}. {g.prep.places}</p>
      {v.code || v.until ? <div className="etoffe mt-5 flex flex-wrap items-end gap-x-10 gap-y-3 px-5 py-4">
        {v.code ? <p><span className="block font-bold">{l.code}</span><span className="compte text-5xl tracking-[0.14em] select-all" data-code>{v.code}</span></p> : null}
        {v.code ? <button type="button" className="lien-p" onClick={() => { void navigator.clipboard?.writeText(v.code!).then(() => setCopie(true), () => {}); }}>{copie ? l.copie : l.copier}</button> : null}
        {v.until ? <p className="ml-auto text-right"><span className="block font-bold">{l.dans}</span><span className="compte text-5xl text-[var(--brique)]"><Countdown until={v.until} now={v.now} onEnd={fin} /></span></p> : null}
      </div> : null}
      <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-x-3 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(6.500rem,1fr))]">{v.seats.map((s, k) => <li key={s.i} className="arrive text-center" style={{ animationDelay: `${Math.min(k, 12) * 60}ms` }}><Portrait look={s.look} moi={s.me} /><span className="mt-1.5 block truncate text-sm font-bold">{s.me ? l.toi : s.short}</span></li>)}</ul>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        {v.host && !v.until ? <button type="button" className="perle corail !min-h-14 !text-xl" onClick={lance} disabled={occupe}>{l.partir}</button> : v.until ? null : <p className="font-bold">{v.access === "CLASS" ? l.prof : l.attend}</p>}
        {v.me === null ? null : <button type="button" className="lien-p" onClick={quitte}>{l.quitter}</button>}
      </div>
    </section>
  );
}

const TALA = tala("lit").svg(6);
/** Le silence avant la première carte : Tala se pose, compte, et lit. Un toucher passe. */
export function Ouverture({ v, fini }: { v: MatchView; fini: () => void }) {
  const g = useC(), a = useAmbiance(), [i, setI] = useState(0), dernier = g.compte.length - 1;
  useEffect(() => { if (i > dernier) { fini(); return; } a.play(i === dernier ? "gong" : "compte"); const t = setTimeout(() => setI(i + 1), i === 0 ? 1100 : 600); return () => clearTimeout(t); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const gens = [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 8);
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--nuit)] text-[var(--ivoire)]" onClick={fini}>
      <Bande motif="losange" />
      <div className="grid flex-1 place-items-center px-4 text-center"><div>
        <div className="mx-auto flex max-w-4xl justify-center text-[clamp(1.400rem,6vw,2.800rem)]"><Titre clair className="justify-center">{v.modeName}</Titre></div>
        <Perlage svg={TALA} className="mx-auto mt-6 w-32 sm:w-44" />
        <div key={i} className="tourne mx-auto my-5 grid h-24 w-44 place-items-center rounded-lg bg-[var(--ivoire)] text-[var(--noir)] shadow-[0_0_0_4px_#ffc22e] sm:h-32 sm:w-60" aria-live="assertive"><span className="text-4xl font-bold sm:text-5xl">{g.compte[Math.min(i, dernier)]}</span></div>
        <ul className="flex justify-center gap-1">{gens.map((x) => <li key={x.i} className="w-10 sm:w-16"><Portrait look={x.look} moi={x.me} /></li>)}</ul>
      </div></div>
      <Bande motif="losange" envers />
    </div>
  );
}
