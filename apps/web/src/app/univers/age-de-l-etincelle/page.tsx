import Link from "next/link";
import { notFound } from "next/navigation";
import { joinValleyCodeAction, joinValleyWaitingAction } from "@/app/actions/etincelle";
import { SoundSwitch } from "@/components/univers/age-de-l-etincelle/ambiance";
import { Art, Artisan, Fumeron, Poutres, Sparks, Strate, cover } from "@/components/univers/age-de-l-etincelle/art";
import { VALLEE, VIGNETTE } from "@/components/univers/age-de-l-etincelle/dessins";
import { Intro } from "@/components/univers/age-de-l-etincelle/intro";
import { getE } from "@/i18n/etincelle-server";
import { getU } from "@/i18n/univers-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const HUB = "/univers/age-de-l-etincelle";
/** La vallée en coupe : le village en haut, et un chantier dans chaque alcôve des couches du sol. */
export default async function Vallee({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, e: t } = await getE(), { u } = await getU(), { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "age-de-l-etincelle", new Date(), locale).catch((x) => { if (x instanceof LearningError) notFound(); throw x; });
  const width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100, rows = Array.from({ length: Math.ceil(h.modes.length / 3) }, (_, i) => h.modes.slice(i * 3, i * 3 + 3)), wrap = "mx-auto max-w-5xl px-4";
  return (
    <main>
      <div className={wrap}>
        <header className="flex items-center gap-2 pt-3"><Link href="/univers" className="e-plaque pierre petit">{t.hub.back}</Link><span className="ml-auto"><SoundSwitch /></span></header>
        <h1 className="mt-6 text-[clamp(1.75rem,7.6vw,4.2rem)]"><Poutres>{t.name}</Poutres></h1>
        <p className="mt-3 max-w-xl text-lg leading-snug font-bold">{t.tag}</p>
      </div>
      <Art svg={cover(VALLEE, "xMidYMax")} className="mt-2 h-40 overflow-hidden sm:h-56 [&>svg]:!h-full" />
      <Strate k={0} joint={false} className="border-t-[3px] border-encre pt-6 pb-12">
        <div className={wrap}>
          <div className="grid gap-5 sm:grid-cols-[1fr_20rem] sm:items-center">
            <div><p className="e-titre text-2xl">{t.hub.hello(h.me.name)}</p><p className="mt-1 leading-snug">{t.hub.pick}</p></div>
            <Link href={`${HUB}/etabli`} className="e-dalle flex items-end gap-3 px-4 pt-2 pb-3">
              <Artisan look={h.me.look} className="w-16 shrink-0" />
              <span className="min-w-0 flex-1"><span className="e-titre block text-lg">{t.ranks[h.rank]}</span><span className="mt-1.5 block h-3.5 border-[2.5px] border-encre bg-white"><span className="block h-full bg-[#c9622a]" style={{ width: `${width}%` }} /></span><span className="mt-1.5 block text-sm font-bold underline decoration-2 underline-offset-4">{t.hub.book}</span></span>
            </Link>
          </div>
          {erreur ? <p role="alert" className="e-dalle mt-5 max-w-xl px-5 py-3 font-bold !text-piment-700">{erreur.slice(0, 200)}</p> : null}
          {h.live.length || h.waiting.length ? (
            <div className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {h.live.length ? <section><h2 className="text-xl">{t.hub.live}</h2><ul className="mt-2 space-y-2">{h.live.map((m) => <li key={m.id} className="e-dalle flex items-center gap-3 px-4 py-3"><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="e-plaque petit">{t.hub.resume}</Link></li>)}</ul></section> : null}
              {h.waiting.length ? <section><h2 className="text-xl">{t.hub.waiting}</h2><ul className="mt-2 space-y-2">{h.waiting.map((m) => <li key={m.id} className="e-dalle flex items-center gap-3 px-4 py-3"><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.hub.classMatch(m.className ?? "") : t.hub.levelMatch(m.players)}</span></span><form action={joinValleyWaitingAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="e-plaque petit malachite">{t.hub.join}</button></form></li>)}</ul></section> : null}
            </div>
          ) : null}
        </div>
      </Strate>
      {rows.map((row, k) => (
        <Strate key={row[0]!.code} k={k + 1} className="pt-7 pb-12">
          <div className={wrap}>
            <p className="mb-4 text-sm font-bold" aria-hidden>{t.hub.strata[(k + 1) % 5]}</p>
            <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-3">
              {row.map((m) => <li key={m.code}><Link href={`${HUB}/${m.code}`} className="e-chantier"><span className="e-cadre"><Art svg={VIGNETTE[m.code] ?? ""} /></span><span className="min-w-0"><span className="nom e-titre block text-xl">{m.name}</span><span className="mt-0.5 block leading-snug">{t.modes[m.code]?.short}</span><span className="mt-1 flex flex-wrap items-center gap-x-2 text-sm"><Sparks n={m.stars} label={t.book.stars(m.stars)} className={m.stars ? "w-6" : "w-5"} />{t.hub.played(m.played, m.won)}</span></span></Link></li>)}
            </ul>
          </div>
        </Strate>
      ))}
      <Strate k={rows.length + 1} className="pt-9 pb-14">
        <div className={`${wrap} flex flex-wrap items-end justify-between gap-6`}>
          <form action={joinValleyCodeAction} className="flex flex-wrap items-end gap-3">
            <label className="font-bold">{u.portal.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC234" aria-label={u.portal.codeLabel} className="e-titre mt-1 block h-12 w-44 border-[3px] border-encre bg-white px-3 text-2xl text-encre uppercase placeholder:text-encre/30" /></label>
            <button className="e-plaque">{u.portal.join}</button></form>
          <Intro first={h.points === 0 && !h.live.length} look={h.me.look} />
          <p className="flex items-end gap-2 leading-snug font-bold"><Fumeron className="w-16 shrink-0" />{t.hub.deep}</p>
        </div>
      </Strate>
    </main>
  );
}
