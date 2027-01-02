import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS as PALIERS } from "@p2/pedagogy/client";
import { joueur } from "@p2/game/src/six-sur-le-terrain/gens";
import { etape } from "@p2/game/src/six-sur-le-terrain/objets";
import { Ballons, Ecusson, Embleme, Image } from "@/components/univers/six-sur-le-terrain/art";
import { getSix } from "@/i18n/six-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** La carte du joueur : lui en maillot, son rang, ses écussons, et ce qu'il a fait mode par mode. */
export default async function Carnet() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getSix(), r = g.carnet;
  const h = await universeHub(s.user.id, "six-sur-le-terrain", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }), gagnes = h.modes.filter((m) => h.items.includes(m.code)), coupes = Object.keys(g.trophees).filter((c) => h.items.includes(c));
  return (
    <main className="pb-16">
      <div className="bg-[var(--encre)] px-4 text-white"><Link href="/univers/six-sur-le-terrain" className="lien-h">{g.nom}</Link></div>
      <div className="mx-auto max-w-5xl px-4">
        <h1 className="titre mt-7 text-[clamp(2.4rem,10vw,5rem)]">{r.titre}</h1>
        <div className="panneau mt-8 grid sm:grid-cols-[15rem_1fr]">
          <div className="trame flex items-end justify-center bg-[var(--cyan)] px-6 pt-5 [--point:#0079ad]"><Image svg={joueur(h.me.look, { pose: "montre", mine: "rire", numero: 6 })} className="w-44 sm:w-52" /></div>
          <div className="p-5 sm:p-7"><p>{h.me.name}</p><p className="bois text-4xl italic">{g.rangs[h.rank]}</p><p className="score mt-3 text-3xl text-[var(--mer)]">{r.points(h.points)}</p><p className="mt-1">{h.to ? r.prochain(h.to - h.points, g.rangs[h.rank + 1]!) : r.sommet}</p>
            <ol className="mt-4 space-y-1">{PALIERS.map((de, i) => { const a = PALIERS[i + 1] ?? de, part = i < h.rank ? 1 : i > h.rank ? 0 : a > de ? (h.points - de) / (a - de) : 1; return <li key={de} aria-current={i === h.rank ? "step" : undefined} className={cn("grid grid-cols-[1fr_4rem] items-center gap-3 sm:grid-cols-[12rem_1fr_4rem]", i === h.rank ? "font-bold" : i > h.rank ? "text-encre-3" : "")}><span>{g.rangs[i]}</span><span className="h-3 -skew-x-12 bg-[var(--voile)] max-sm:order-last max-sm:col-span-2"><span className={cn("block h-full", i === h.rank ? "bg-[var(--magenta)]" : "bg-[var(--cyan)]")} style={{ width: `${part * 100}%` }} /></span><span className="score text-right">{de}</span></li>; })}</ol>
            <p className="mt-4 text-sm leading-snug">{r.comment}</p></div>
        </div>
        <h2 className="mt-12 text-4xl">{r.ecussons}</h2>
        {coupes.length ? <ul className="mt-4 flex flex-wrap gap-6">{coupes.map((c) => <li key={c} className="w-28 text-center"><Image svg={etape(2, "ici")} /><span className="mt-2 block text-sm leading-tight font-bold">{g.trophees[c]}</span></li>)}</ul> : null}
        {gagnes.length ? <ul className="mt-5 grid grid-cols-3 gap-x-4 gap-y-7 sm:grid-cols-5">{gagnes.map((m) => <li key={m.code} className="text-center"><Ecusson mode={m.code} className="mx-auto w-20 sm:w-28" /><span className="mt-2 block text-sm leading-tight font-bold">{g.ecussons[m.code]}</span></li>)}</ul> : <p className="mt-2">{r.aucun}</p>}
        <h2 className="mt-12 text-4xl">{r.modes}</h2>
        <ul className="mt-4 grid gap-x-10 gap-y-2 sm:grid-cols-2">{h.modes.map((m) => <li key={m.code}><Link href={`/univers/six-sur-le-terrain/${m.code}`} className="flex items-center gap-3 border-l-[6px] border-[var(--cyan)] bg-white p-2 hover:border-[var(--magenta)]"><Embleme mode={m.code} className="w-12 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{g.hangar.joue(m.played, m.won)}</span></span><Ballons n={m.stars} texte={r.ballons(m.stars)} className="w-5" /></Link></li>)}</ul>
      </div>
    </main>
  );
}
