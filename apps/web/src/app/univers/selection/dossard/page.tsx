import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS } from "@p2/pedagogy/client";
import { Body, Emblem, Hoops, Medal } from "@/components/univers/selection/art";
import { GROUPS } from "@/components/univers/selection/groups";
import { getS } from "@/components/univers/selection/text-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** Le dossard : grade, feu, anneaux par mode et médailles. */
export default async function Dossard() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getS();
  const h = await universeHub(s.user.id, "selection", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const next = h.to ? t.ranks[h.rank + 1]! : null, order: string[] = GROUPS.flatMap(([, c]) => [...c]), modes = [...h.modes].sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code)), medals = h.items.filter((i) => t.items[i]);
  return (
    <main className="gradins pb-16">
      <div className="mx-auto max-w-3xl px-4 pt-3">
        <Link href="/univers/selection" className="depart chaux petit ml-1.5">{t.name}</Link>
        <h1 className="mt-8 text-4xl sm:text-5xl">{t.card.title}</h1>
        <div className="mt-6 grid items-end gap-x-8 sm:grid-cols-[13rem_1fr]">
          <Body look={h.me.look} pose="bras" aura={Math.min(4, 2 + Math.floor(h.rank / 2))} n={h.rank + 1} className="mx-auto -mb-4 w-60 sm:-ml-6 sm:w-64" />
          <div className="papier-chaux px-5 py-5">
            <p className="font-bold">{h.me.name}</p><p className="large text-4xl text-laterite-600">{t.ranks[h.rank]}</p><p className="mt-1 text-lg font-bold">{t.card.points(h.points)}</p>
            <ol className="mt-5 flex gap-1.5" aria-label={t.card.title}>{FURTIF_RANKS.map((from, i) => { const to = FURTIF_RANKS[i + 1] ?? from, part = i < h.rank ? 1 : i === h.rank ? (to > from ? (h.points - from) / (to - from) : 1) : 0; return <li key={from} className="min-w-0 flex-1"><span className="block h-3 overflow-hidden rounded-full bg-craie-2"><span className="block h-full bg-[var(--terre)]" style={{ width: `${part * 100}%` }} /></span><span className={cn("mt-1 block text-[0.68rem] leading-tight font-bold", i === h.rank ? "" : "max-sm:sr-only")}>{t.ranks[i]}</span></li>; })}</ol>
            <p className="mt-3 font-bold">{next && h.to ? t.card.next(h.to - h.points, next) : t.card.top}</p><p className="mt-1 text-sm leading-snug">{t.card.how}</p>
          </div>
        </div>
        <ul className="mt-9 border-t-3 border-craie-blanche">
          {modes.map((m) => <li key={m.code} className="border-b border-[var(--nuit3)]"><Link href={`/univers/selection/${m.code}`} className="flex items-center gap-4 py-2.5 hover:bg-[var(--nuit2)]"><Emblem mode={m.code} className="w-11 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{t.hub.played(m.played, m.won)}</span></span><Hoops n={m.stars} text={t.card.stars(m.stars)} className="w-6" /></Link></li>)}
        </ul>
        <h2 className="mt-10 text-3xl">{t.card.items}</h2>
        {medals.length ? <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-5">{medals.map((i) => <li key={i} className="w-24 text-center"><Medal mode={i} className="mx-auto w-20" /><span className="mt-1 block text-sm leading-tight font-bold">{t.items[i]}</span></li>)}</ul> : <p className="mt-2">{t.card.noItems}</p>}
      </div>
    </main>
  );
}
