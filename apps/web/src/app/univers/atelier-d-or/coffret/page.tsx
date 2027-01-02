import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS as RANGS } from "@p2/pedagogy/client";
import { Artisan, Enseigne, Poincon, Vue } from "@/components/univers/atelier-d-or/art";
import { getA } from "@/i18n/atelier-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** Le coffret : le rang, les points d'atelier et les poinçons de chaque mode. */
export default async function Coffret() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getA(), f = t.file;
  const h = await universeHub(s.user.id, "atelier-d-or", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-4xl px-4 pb-14">
      <div className="pt-3"><Link href="/univers/atelier-d-or" className="lien">{t.name}</Link></div>
      <h1 className="mt-3"><Enseigne wide={700} className="[&>svg]:max-h-28">{f.title}</Enseigne></h1>
      <div className="plaquette mt-6 grid gap-x-8 px-5 pt-5 sm:grid-cols-[13rem_1fr] sm:px-8">
        <Artisan look={h.me.look} humeur="joie" className="w-40 self-end max-sm:order-last max-sm:mx-auto sm:w-full" />
        <div className="pb-6"><p className="font-bold">{h.me.name}</p><p className="filigrane text-3xl">{t.ranks[h.rank]}</p><p className="mt-1">{f.points(h.points)}. {h.to ? f.next(h.to - h.points, t.ranks[h.rank + 1]!) : f.top}</p>
          <ol className="mt-4 space-y-1.5">{RANGS.map((from, i) => { const to = RANGS[i + 1] ?? from, part = i < h.rank ? 1 : i > h.rank ? 0 : to > from ? (h.points - from) / (to - from) : 1; return <li key={from} className={cn("grid grid-cols-[9.5rem_1fr] items-center gap-3 text-sm", i === h.rank ? "font-bold" : i > h.rank ? "text-encre-2" : "")}>{t.ranks[i]}<span className="block h-3 overflow-hidden rounded-full border-2 border-[var(--bord)] bg-[var(--lilas)]"><span className="block h-full bg-[var(--safran)]" style={{ width: `${Math.min(1, part) * 100}%` }} /></span></li>; })}</ol>
          <p className="mt-4 text-sm leading-snug">{f.how}</p></div>
      </div>
      <h2 className="mt-10 text-3xl">{f.items}</h2>{h.modes.some((m) => m.stars) ? null : <p className="mt-1 max-w-prose">{f.noItems}</p>}
      <ul className="mt-4 space-y-2">{h.modes.map((m) => <li key={m.code}><Link href={`/univers/atelier-d-or/${m.code}`} className="alveole !gap-4"><Vue mode={m.code} className="w-20 shrink-0 !rounded-lg !border-2" /><span className="min-w-0 flex-1"><span className="filigrane block text-lg leading-tight">{m.name}</span><small>{t.hub.played(m.played, m.won)}</small></span><span className="flex shrink-0 gap-0.5"><span className="sr-only">{f.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Poincon key={k} on={m.stars >= k} className="w-8" />)}</span></Link></li>)}</ul>
    </main>
  );
}
