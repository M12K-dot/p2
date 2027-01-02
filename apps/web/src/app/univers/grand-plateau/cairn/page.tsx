import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS as RANKS } from "@p2/pedagogy/client";
import { Art, Joueur, Medaille, Pierre, VUES } from "@/components/univers/grand-plateau/art";
import { getP } from "@/i18n/plateau-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** Le cairn du joueur : son rang, son assise, et les pierres rapportées de chaque plateau gagné. */
export default async function Cairn() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, p } = await getP(), f = p.file;
  const h = await universeHub(s.user.id, "grand-plateau", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }), won = h.modes.filter((m) => h.items.includes(m.code));
  return (
    <main className="mx-auto max-w-4xl px-4 pb-14">
      <div className="pt-3"><Link href="/univers/grand-plateau" className="lien">{p.name}</Link></div>
      <h1 className="grave mt-3 text-5xl sm:text-7xl">{f.title}</h1>
      <div className="dalle mt-6 grid gap-x-8 px-5 py-5 sm:grid-cols-[13rem_1fr] sm:px-8">
        <Joueur look={h.me.look} className="w-40 self-center max-sm:mx-auto sm:w-full" />
        <div><p className="text-xl font-bold">{h.me.name}</p><p className="taille text-4xl">{p.ranks[h.rank]}</p><p className="mt-1">{f.points(h.points)}. {h.to ? f.next(h.to - h.points, p.ranks[h.rank + 1]!) : f.top}</p>
          <ol className="mt-4 space-y-1.5">{RANKS.map((from, i) => { const to = RANKS[i + 1] ?? from, part = i < h.rank ? 1 : i > h.rank ? 0 : to > from ? (h.points - from) / (to - from) : 1; return <li key={from} className={cn("grid grid-cols-[8rem_1fr] items-center gap-3 text-sm", i === h.rank ? "font-bold" : i > h.rank ? "text-encre-3" : "")}>{p.ranks[i]}<span className="block h-2 overflow-hidden rounded-full bg-[#dcc597]"><span className="block h-full bg-[var(--or)]" style={{ width: `${part * 100}%` }} /></span></li>; })}</ol>
          <p className="mt-4 text-sm leading-snug">{f.how}</p></div>
      </div>
      <h2 className="mt-10 text-3xl">{f.items}</h2>
      {won.length ? <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-4">{won.map((m, i) => <li key={m.code} className="w-24 text-center"><Pierre c={i % 4} k={i} className="mx-auto w-16" /><span className="mt-1 block text-sm leading-tight font-bold">{m.name}</span></li>)}</ul> : <p className="mt-2 max-w-prose">{f.noItems}</p>}
      <ul className="mt-9 space-y-3.5">{h.modes.map((m) => <li key={m.code}><Link href={`/univers/grand-plateau/${m.code}`} className="dalle flex items-center gap-4 overflow-hidden pr-4"><Art svg={VUES[m.code] ?? ""} className="w-24 shrink-0" /><span className="min-w-0 flex-1 py-2"><span className="taille block text-lg">{m.name}</span><span className="text-sm">{p.hub.played(m.played, m.won)}</span></span><span className="flex"><span className="sr-only">{f.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Medaille key={k} on={m.stars >= k} className="w-8" />)}</span></Link></li>)}</ul>
    </main>
  );
}
