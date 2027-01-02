import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS } from "@p2/pedagogy/client";
import { Agent, Art, PIECE, Star } from "@/components/univers/furtif/art";
import { getU } from "@/i18n/univers-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** Le dossier de l'agent : grade, mérite, étoiles par mode et pièces gagnées. */
export default async function Dossier() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, u } = await getU(), t = u.f;
  const h = await universeHub(s.user.id, "classe-furtive", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const next = h.to ? t.ranks[h.rank + 1]! : null;
  return (
    <main className="mx-auto max-w-3xl px-4 pt-3 pb-14">
      <Link href="/univers/classe-furtive" className="ticket encre petit">{t.name}</Link>
      <h1 className="mt-6 text-5xl sm:text-6xl">{t.file.title}</h1>
      <div className="feuille mt-6 px-5 py-5 [--papier:#d9b987] sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-end gap-5">
          <div className="feuille shrink-0 rotate-[-2deg] px-2 pt-2 [--papier:#fff8e8]"><Agent look={h.me.look} className="w-36" /></div>
          <div className="min-w-56 flex-1"><p className="affiche text-3xl">{h.me.name}</p><p className="frappe mt-2 inline-block border-4 border-[#a92412] px-3 py-1 text-2xl font-black text-[#a92412] affiche">{t.ranks[h.rank]}</p>
            <p className="machine mt-3">{t.file.points(h.points)}</p></div>
        </div>
        <ol className="mt-6 flex gap-1" aria-label={t.file.title}>{FURTIF_RANKS.map((from, i) => { const to = FURTIF_RANKS[i + 1] ?? from, part = h.points >= to || i < h.rank ? 1 : i === h.rank && to > from ? (h.points - from) / (to - from) : i === h.rank ? 1 : 0; return <li key={from} className="flex-1"><span className="block h-4 bg-encre p-[2px]"><span className="block h-full bg-[var(--rouge)]" style={{ width: `${part * 100}%` }} /></span><span className={cn("mt-1 block text-[0.68rem] leading-tight font-bold", i === h.rank ? "" : "max-sm:sr-only")}>{t.ranks[i]}</span></li>; })}</ol>
        <p className="mt-3 font-bold">{next && h.to ? t.file.next(h.to - h.points, next) : t.file.top}</p>
        <p className="mt-1 text-sm">{t.file.how}</p>
      </div>
      <ul className="mt-8 divide-y-2 divide-encre border-y-2 border-encre">
        {h.modes.map((m) => <li key={m.code}><Link href={`/univers/classe-furtive/${m.code}`} className="flex items-center gap-3 py-3 hover:bg-[#ffd95e]"><span className="min-w-0 flex-1"><span className="affiche block text-2xl">{m.name}</span><span className="text-sm">{t.hub.played(m.played, m.won)}</span></span><span className="flex"><span className="sr-only">{t.file.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Star key={k} on={m.stars >= k} className="w-7" />)}</span></Link></li>)}
      </ul>
      <h2 className="mt-9 text-4xl">{t.file.items}</h2>
      {h.items.length ? <ul className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4 border-b-8 border-encre px-2 pb-1">{h.items.map((i) => <li key={i} className="w-20 text-center">{PIECE[i] ? <Art svg={PIECE[i]} className="mx-auto w-16" /> : null}<span className="block text-xs leading-tight font-bold">{t.file.item[i] ?? i}</span></li>)}</ul> : <p className="mt-2 border-b-8 border-encre pb-10">{t.file.noItems}</p>}
    </main>
  );
}
