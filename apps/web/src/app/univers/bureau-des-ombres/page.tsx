import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/bureau-des-ombres/ambiance";
import { Art, Detective, Medal, VIEW } from "@/components/univers/bureau-des-ombres/art";
import { RecitDebut } from "@/components/univers/bureau-des-ombres/recit-debut";
import { getB } from "@/i18n/bureau-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";
import { joinCaseByCode, joinWaitingCase } from "./actions";

/** Le mur des affaires : chaque mode est une photo épinglée, et le fil rouge les relie. */
export default async function Bureau({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, b } = await getB(), t = b.hub, { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "bureau-des-ombres", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const medals = h.modes.reduce((n, m) => n + m.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex items-center gap-2 pt-3"><Link href="/univers" className="lien">{t.back}</Link><span className="ml-auto"><SoundSwitch /></span></header>
      <div className="mt-4 grid gap-x-12 gap-y-6 lg:grid-cols-[1fr_21rem] lg:items-end">
        <div><h1 className="text-[clamp(2.6rem,11vw,6.2rem)]"><span className="store">{b.name}</span></h1><p className="mt-3 max-w-prose text-lg leading-snug">{b.tag}</p></div>
        <Link href="/univers/bureau-des-ombres/dossier" className="papier flex items-end gap-3 pt-2 pr-4 transition-colors hover:bg-[var(--lampe)]"><Detective look={h.me.look} className="w-24 shrink-0" />
          <span className="min-w-0 flex-1 pb-3"><span className="block text-sm">{t.hello(h.me.name)}</span><span className="plaque block text-2xl">{b.ranks[h.rank]}</span><span className="mt-2 block h-2 bg-[var(--brouillard)]"><span className="block h-full bg-[var(--rouge)]" style={{ width: `${width}%` }} /></span><span className="mt-1.5 flex items-center gap-1.5 text-sm font-bold"><span className="underline decoration-[var(--rouge)] decoration-2 underline-offset-4">{t.file}</span><Medal on className="ml-auto w-6" />{medals}</span></span></Link>
      </div>
      {erreur ? <p role="alert" className="mt-6 max-w-xl bg-[var(--rouge)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : null}

      {h.live.length || h.waiting.length ? <section className="papier mt-7 grid gap-x-10 gap-y-5 px-5 py-4 sm:grid-cols-2">
        {h.live.length ? <div><h2 className="text-xl">{t.live}</h2><ul className="divide-y divide-[var(--brouillard)]">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="faisceau fil petit">{t.resume}</Link></li>)}</ul></div> : null}
        {h.waiting.length ? <div><h2 className="text-xl">{t.waiting}</h2><ul className="divide-y divide-[var(--brouillard)]">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.classMatch(m.className ?? "") : t.levelMatch(m.players)}</span></span><form action={joinWaitingCase}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="faisceau encre petit">{t.join}</button></form></li>)}</ul></div> : null}
      </section> : null}

      <section aria-label={t.wall} className="mt-8"><h2 className="text-2xl">{t.pick}</h2>
        <ul className="mur mt-6 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-9 sm:gap-y-12 lg:grid-cols-5">
          {h.modes.map((m, i) => <li key={m.code} className={cn(["sm:mt-0", "sm:mt-6", "sm:mt-2", "sm:mt-8", "sm:mt-1"][i % 5], i % 2 ? "max-sm:mt-6" : "")}>
            {i < h.modes.length - 1 ? <svg className="corde top-0 left-1/2 h-8 w-[calc(100%+2.25rem)] max-sm:w-[calc(100%+1rem)]" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><line className="max-sm:hidden" x1="0" y1="0" x2="100" y2={[75, -50, 75, -88, -10][i % 5]} /><line className="sm:hidden" x1="0" y1="0" x2="100" y2={i % 2 ? -20 : 75} /></svg> : null}
            <i aria-hidden className="punaise" />
            <Link href={`/univers/bureau-des-ombres/${m.code}`} className="photo">
              <Art svg={VIEW[m.code] ?? ""} className="vue" />
              <span className="plaque mt-2 block text-[1.02rem] sm:text-lg">{m.name}</span><span className="mt-0.5 block text-sm leading-snug">{b.modes[m.code]?.short}</span>
              <span className="mt-1.5 flex items-center gap-0.5"><span className="sr-only">{b.file.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Medal key={k} on={m.stars >= k} className="w-5" />)}</span><span className="mt-0.5 block text-xs text-encre-2">{t.played(m.played, m.won)}</span>
            </Link></li>)}
        </ul>
      </section>

      <section className="mt-12 flex flex-wrap items-end justify-between gap-6">
        <form action={joinCaseByCode} className="flex flex-wrap items-end gap-3"><label className="font-bold">{t.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={t.codeLabel} className="deposition mt-1 block h-12 w-44 border-b-4 border-[var(--rouge)] bg-[var(--pale)] px-3 text-2xl text-[var(--noir)] uppercase" /></label><button className="faisceau">{t.joinCode}</button></form>
        <RecitDebut first={h.points === 0 && !h.live.length} look={h.me.look} />
      </section>
    </main>
  );
}
