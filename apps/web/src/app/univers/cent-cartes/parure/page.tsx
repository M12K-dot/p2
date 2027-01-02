import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS as PALIERS } from "@p2/pedagogy/client";
import { Embleme, Etoiles, Medaillon, Portrait, Titre } from "@/components/univers/cent-cartes/art";
import { getC } from "@/i18n/cent-cartes-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const GRAINS = ["#b57446", "#86482a", "#c77f0c", "#1746d1", "#e23b2e", "#ffc22e", "#16b3b0"] as const;
/** La parure de l'élève : son rang, ses perles, et ce qu'il a gagné mode par mode. */
export default async function Parure() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getC(), r = g.parure;
  const h = await universeHub(s.user.id, "cent-cartes", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }), gagnes = h.modes.filter((m) => h.items.includes(m.code));
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16">
      <Link href="/univers/cent-cartes" className="lien-p">{g.nom}</Link>
      <h1 className="mt-3 text-[clamp(1.900rem,9vw,3.600rem)]"><Titre>{r.titre}</Titre></h1>
      <div className="mt-7 grid gap-x-12 gap-y-6 sm:grid-cols-[12rem_1fr]">
        <div className="max-sm:flex max-sm:items-center max-sm:gap-4"><Portrait look={h.me.look} moi className="w-28 shrink-0 sm:w-full" /><div><p className="mt-2 text-2xl font-bold">{g.rangs[h.rank]}</p><p>{h.me.name}</p></div></div>
        <div><p className="compte text-4xl">{r.points(h.points)}</p><p className="mt-1">{h.to ? r.prochain(h.to - h.points, g.rangs[h.rank + 1]!) : r.sommet}</p>
          <ol className="mt-5 border-l-[3px] border-dotted border-[var(--noir)]">{PALIERS.map((de, i) => <li key={de} aria-current={i === h.rank ? "step" : undefined} className={cn("flex items-center gap-4 py-1.5", i === h.rank ? "text-lg font-bold" : "")}><span aria-hidden className={cn("-ml-[0.95rem] size-7 shrink-0 rounded-full shadow-[0_0_0_3px_#f7f0e1,0_0_0_5px_#1c1420]", i > h.rank ? "opacity-35" : "")} style={{ background: `radial-gradient(circle at 34% 30%, rgb(255 255 255 / 0.75) 0 16%, transparent 18%), ${GRAINS[i]}` }} /><span className="flex-1">{g.rangs[i]}</span><span className="compte">{de}</span></li>)}</ol>
          <p className="mt-4 max-w-prose leading-snug">{r.comment}</p></div>
      </div>
      <h2 className="mt-10 text-3xl">{r.medaillons}</h2>
      {gagnes.length ? <ul className="mt-4 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-5">{gagnes.map((m) => <li key={m.code} className="text-center"><Medaillon mode={m.code} className="mx-auto w-20 sm:w-28" /><span className="mt-2 block text-sm leading-tight font-bold">{g.medaillons[m.code]}</span></li>)}</ul> : <p className="mt-2">{r.aucun}</p>}
      <ul className="mt-10 grid gap-x-12 border-t-2 border-[var(--noir)] sm:grid-cols-2">{h.modes.map((m) => <li key={m.code} className="border-b border-[var(--color-trait)]"><Link href={`/univers/cent-cartes/${m.code}`} className="flex items-center gap-3 py-2 hover:bg-[var(--ivoire)]"><Embleme mode={m.code} className="w-12 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{g.hall.joue(m.played, m.won)}</span></span><Etoiles n={m.stars} texte={r.etoiles(m.stars)} className="w-4" /></Link></li>)}</ul>
    </main>
  );
}
