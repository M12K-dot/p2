import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS } from "@p2/pedagogy/client";
import { Art, Artisan, Sparks } from "@/components/univers/age-de-l-etincelle/art";
import { PIECE } from "@/components/univers/age-de-l-etincelle/dessins";
import { getE } from "@/i18n/etincelle-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const HUB = "/univers/age-de-l-etincelle";
/** L'établi : titre, savoir, étincelles par chantier et objets gagnés. */
export default async function Etabli() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, e: t } = await getE();
  const h = await universeHub(s.user.id, "age-de-l-etincelle", new Date(), locale).catch((x) => { if (x instanceof LearningError) notFound(); throw x; }), next = h.to ? t.ranks[h.rank + 1]! : null;
  return (
    <main className="mx-auto max-w-3xl px-4 pt-3 pb-14">
      <Link href={HUB} className="e-plaque pierre petit">{t.place}</Link>
      <h1 className="mt-7 text-4xl sm:text-5xl">{t.book.title}</h1>
      <div className="e-dalle mt-5 px-5 pt-5 pb-6 sm:px-8">
        <div className="flex items-end gap-5"><Artisan look={h.me.look} tool="marteau" className="w-28 shrink-0 sm:w-36" /><div className="min-w-0 flex-1 pb-2"><p className="text-lg font-bold">{h.me.name}</p><p className="e-titre mt-1 text-2xl sm:text-3xl">{t.ranks[h.rank]}</p><p className="mt-1">{t.book.points(h.points)}</p></div></div>
        <ol className="mt-5 flex gap-1.5">{FURTIF_RANKS.map((from, i) => { const to = FURTIF_RANKS[i + 1] ?? from, part = h.points >= to || i < h.rank ? 1 : i === h.rank && to > from ? (h.points - from) / (to - from) : i === h.rank ? 1 : 0; return <li key={from} className="flex-1"><span className="block h-4 border-[2.5px] border-encre bg-white"><span className="block h-full bg-[#c9622a]" style={{ width: `${part * 100}%` }} /></span><span className={cn("mt-1 block text-[0.68rem] leading-tight font-bold", i === h.rank ? "" : "max-sm:sr-only")}>{t.ranks[i]}</span></li>; })}</ol>
        <p className="mt-4 font-bold">{next && h.to ? t.book.next(h.to - h.points, next) : t.book.top}</p><p className="mt-1 text-sm">{t.book.how}</p>
      </div>
      <h2 className="mt-9 text-2xl">{t.book.items}</h2>
      {h.items.length ? <ul className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-4 border-b-[10px] border-[#8a4f2c] px-2 pb-1">{h.items.map((i) => <li key={i} className="w-20 text-center">{PIECE[i] ? <Art svg={PIECE[i]} className="mx-auto w-16" /> : null}<span className="block text-xs leading-tight font-bold">{t.book.item[i] ?? i}</span></li>)}</ul> : <p className="mt-2 border-b-[10px] border-[#8a4f2c] pb-9">{t.book.noItems}</p>}
      <ul className="mt-9 border-t-[3px] border-encre">
        {h.modes.map((m) => <li key={m.code} className="border-b-[3px] border-encre"><Link href={`${HUB}/${m.code}`} className="flex items-center gap-3 py-3 hover:bg-[#d6ecdf]"><span className="min-w-0 flex-1"><span className="e-titre block text-lg">{m.name}</span><span className="text-sm">{t.hub.played(m.played, m.won)}</span></span><Sparks n={m.stars} label={t.book.stars(m.stars)} /></Link></li>)}
      </ul>
    </main>
  );
}
