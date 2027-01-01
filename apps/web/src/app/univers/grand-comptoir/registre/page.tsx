import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS as PALIERS } from "@p2/pedagogy/client";
import { Effigie, Embleme, Poincon, Sceaux, Titre } from "@/components/univers/grand-comptoir/art";
import { getG } from "@/i18n/comptoir-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** Le registre de l'élève : son rang, son renom, et ce qu'il a gagné mode par mode. */
export default async function Registre() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getG(), r = g.registre;
  const h = await universeHub(s.user.id, "grand-comptoir", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }), gagnes = h.modes.filter((m) => h.items.includes(m.code));
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16">
      <Link href="/univers/grand-comptoir" className="lien-c">{g.nom}</Link>
      <h1 className="mt-2 text-[clamp(2.1rem,9vw,4.2rem)]"><Titre>{r.titre}</Titre></h1>
      <div className="feuillet mt-6 grid gap-x-10 gap-y-6 p-6 sm:grid-cols-[12rem_1fr] sm:p-9">
        <div className="text-center max-sm:flex max-sm:items-center max-sm:gap-4 max-sm:text-left"><Effigie look={h.me.look} moi className="w-28 shrink-0 sm:w-full" /><div><p className="romain mt-2 text-2xl">{g.rangs[h.rank]}</p><p>{h.me.name}</p></div></div>
        <div><p className="chiffre text-4xl">{r.points(h.points)}</p><p className="mt-1">{h.to ? r.prochain(h.to - h.points, g.rangs[h.rank + 1]!) : r.sommet}</p>
          <ol className="filets mt-4">{PALIERS.map((de, i) => { const a = PALIERS[i + 1] ?? de, part = i < h.rank ? 1 : i > h.rank ? 0 : a > de ? (h.points - de) / (a - de) : 1; return <li key={de} aria-current={i === h.rank ? "step" : undefined} className={cn("grid grid-cols-[1fr_5rem] items-center gap-4 border-b border-[var(--color-trait)] py-1.5 sm:grid-cols-[11rem_1fr_4rem]", i === h.rank ? "font-bold" : i > h.rank ? "text-encre-3" : "")}><span>{g.rangs[i]}</span><span className="h-2 border border-current max-sm:order-last max-sm:col-span-2"><span className="block h-full bg-current" style={{ width: `${part * 100}%` }} /></span><span className="chiffre text-right">{de}</span></li>; })}</ol>
          <p className="mt-3 text-sm leading-snug">{r.comment}</p></div>
      </div>
      <h2 className="mt-10 text-3xl">{r.poincons}</h2>
      {gagnes.length ? <ul className="mt-4 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-5">{gagnes.map((m) => <li key={m.code} className="text-center"><Poincon mode={m.code} className="mx-auto w-20 sm:w-24" /><span className="mt-2 block text-sm leading-tight font-bold">{g.poincons[m.code]}</span></li>)}</ul> : <p className="mt-2">{r.aucun}</p>}
      <h2 className="sr-only">{g.hall.choisis}</h2>
      <ul className="filets mt-10 grid gap-x-12 sm:grid-cols-2">{h.modes.map((m) => <li key={m.code} className="border-b border-[var(--color-trait)]"><Link href={`/univers/grand-comptoir/${m.code}`} className="flex items-center gap-3 py-2 hover:bg-[var(--papier)]"><Embleme mode={m.code} className="w-12 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{g.hall.joue(m.played, m.won)}</span></span><Sceaux n={m.stars} texte={r.sceaux(m.stars)} className="w-5" /></Link></li>)}</ul>
    </main>
  );
}
