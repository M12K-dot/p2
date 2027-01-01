import Link from "next/link";
import { notFound } from "next/navigation";
import { cle, panorama, vignette } from "@p2/game/src/domaine/vignettes";
import { joinEstateCodeAction, joinEstateWaitingAction } from "@/app/actions/domaine";
import { SoundSwitch } from "@/components/univers/domaine/ambiance";
import { Anneau, Art, Marches, Phalenes, Pion, cover } from "@/components/univers/domaine/art";
import { HEURES } from "@/components/univers/domaine/heures";
import { Intro } from "@/components/univers/domaine/intro";
import { getD } from "@/i18n/domaine-server";
import { getU } from "@/i18n/univers-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const HUB = "/univers/domaine";
/** Le Domaine à la tombée du jour, puis la nuit heure par heure : trois modes à chaque étape, jusqu'à l'aube. */
export default async function Domaine({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, d: t } = await getD(), { u } = await getU(), { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "domaine", new Date(), locale).catch((x) => { if (x instanceof LearningError) notFound(); throw x; });
  const width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100, wrap = "mx-auto max-w-5xl px-4", won = h.modes.filter((m) => h.items.includes(m.code));
  const hours = HEURES.map((x, i) => ({ ...x, ...t.hub.hours[i]!, modes: h.modes.filter((m) => x.modes.includes(m.code)) })).filter((x) => x.modes.length);
  return (
    <main>
      <div className="d-sombre relative overflow-hidden bg-[#8a5fa3] text-[#fff6ea]">
        <Art svg={cover(panorama(), "xMidYMax")} className="h-[21rem] overflow-hidden sm:h-[28rem] [&>svg]:!h-full" />
        <div className={`${wrap} absolute inset-x-0 top-0`}>
          <header className="flex items-center pt-3"><Link href="/univers" className="d-cle petit papier">{t.hub.back}</Link><span className="ml-auto rounded-full bg-[#2b1f47]/70 px-1"><SoundSwitch dark /></span></header>
        </div>
      </div>
      <div className="d-sombre bg-[#295c74] text-[#fff6ea]"><div className={`${wrap} pt-4 pb-12`}>
        <h1 className="text-[clamp(3.6rem,17vw,8rem)] !leading-[0.86]">{t.name}</h1>
        <p className="mt-4 max-w-xl text-lg leading-snug font-bold">{t.tag}</p>
      </div></div>
      <div className="relative d-heure"><Marches fill="#fff6ea" />
        <div className={`${wrap} pt-7 pb-14`}>
          <div className="grid gap-6 sm:grid-cols-[1fr_22rem] sm:items-center">
            <div><p className="d-titre text-3xl">{t.hub.hello(h.me.name)}</p><p className="mt-1 text-lg leading-snug">{t.hub.pick}</p></div>
            <Link href={`${HUB}/trousseau`} className="d-feuille flex items-end gap-4 px-5 pt-4 pb-4 pr-9">
              <Pion look={h.me.look} className="w-16 shrink-0" />
              <span className="min-w-0 flex-1"><span className="d-titre block text-2xl">{t.ranks[h.rank]}</span><span className="mt-1.5 block h-3 overflow-hidden rounded-full bg-[#f3dcc9]"><span className="block h-full rounded-full bg-[#ef5b4c]" style={{ width: `${width}%` }} /></span><span className="mt-2 flex items-center gap-2 text-sm font-bold underline decoration-2 underline-offset-4">{t.hub.book}{won.slice(0, 4).map((m) => <Art key={m.code} svg={cle(m.code)} className="-mr-2.5 w-6" />)}</span></span>
            </Link>
          </div>
          {erreur ? <p role="alert" className="mt-5 max-w-xl rounded-lg bg-piment-50 px-5 py-3 font-bold text-piment-700">{erreur.slice(0, 200)}</p> : null}
          {h.live.length || h.waiting.length ? (
            <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {h.live.length ? <section><h2 className="text-2xl">{t.hub.live}</h2><ul className="mt-3 space-y-3">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 rounded-lg bg-[#fffdf8] px-4 py-3"><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="d-cle petit">{t.hub.resume}</Link></li>)}</ul></section> : null}
              {h.waiting.length ? <section><h2 className="text-2xl">{t.hub.waiting}</h2><ul className="mt-3 space-y-3">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 rounded-lg bg-[#fffdf8] px-4 py-3"><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.hub.classMatch(m.className ?? "") : t.hub.levelMatch(m.players)}</span></span><form action={joinEstateWaitingAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="d-cle petit menthe">{t.hub.join}</button></form></li>)}</ul></section> : null}
            </div>
          ) : null}
        </div>
      </div>
      {hours.map((x, k) => (
        <section key={x.h} className={cn("d-heure pt-9 pb-16", x.dark && "d-sombre text-[#fff6ea]")} style={{ background: x.fill }}>
          <Marches fill={x.fill} flip={k % 2 === 1} />
          <div className={wrap}>
            <h2 className="flex flex-wrap items-baseline gap-x-4"><span className="text-5xl sm:text-6xl">{x.h}</span><span className="text-xl sm:text-2xl">{x.x}</span></h2>
            <ul className="mt-6 grid gap-x-7 gap-y-6 sm:grid-cols-3">
              {x.modes.map((m) => <li key={m.code}><Link href={`${HUB}/${m.code}`} className="d-carte"><Art svg={vignette(m.code)} className="vue" /><span className="min-w-0"><span className="nom d-titre block text-2xl sm:text-[1.7rem]">{m.name}</span><span className="mt-1 block leading-snug">{t.modes[m.code]?.short}</span><span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 text-sm"><Phalenes pale={x.dark} n={m.stars} label={t.book.stars(m.stars)} className="w-6" />{t.hub.played(m.played, m.won)}</span></span></Link></li>)}
            </ul>
          </div>
        </section>
      ))}
      <div className="d-heure pt-9 pb-16"><Marches fill="#fff6ea" />
        <div className={`${wrap} flex flex-wrap items-end justify-between gap-7`}>
          <form action={joinEstateCodeAction} className="flex flex-wrap items-end gap-4">
            <label className="font-bold">{u.portal.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC234" aria-label={u.portal.codeLabel} className="d-titre mt-1.5 block h-13 w-44 rounded-lg bg-[#fffdf8] px-4 text-3xl uppercase shadow-[inset_0_0_0_2px_#d9bda8] placeholder:text-encre/30" /></label>
            <button className="d-cle">{u.portal.join}</button></form>
          <Intro first={h.points === 0 && !h.live.length} look={h.me.look} />
          <Anneau className="w-24 max-sm:hidden" />
        </div>
      </div>
    </main>
  );
}
