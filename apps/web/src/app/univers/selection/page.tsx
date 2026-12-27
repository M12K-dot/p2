import Link from "next/link";
import { notFound } from "next/navigation";
import { joinCodeAction, joinWaitingAction } from "@/app/actions/univers";
import { SoundSwitch } from "@/components/univers/selection/ambiance";
import { Art, Bust, Emblem, Hoops, LIME, Mots, craterArt } from "@/components/univers/selection/art";
import { GROUPS } from "@/components/univers/selection/groups";
import { Intro } from "@/components/univers/selection/intro";
import { getS } from "@/components/univers/selection/text-server";
import { getU } from "@/i18n/univers-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** Le bord du terrain : le stade en haut, puis les modes, chacun dans son couloir. */
export default async function Cratere({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getS(), { u } = await getU(), { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "selection", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const hoops = h.modes.reduce((n, m) => n + m.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main className="pb-16">
      <div className="relative overflow-hidden">
        <Art svg={craterArt(h.me.look).replace("<svg ", '<svg preserveAspectRatio="xMidYMax slice" ')} className="h-[24rem] sm:h-[31rem] [&>svg]:h-full" />
        <div className="absolute inset-x-0 top-0 mx-auto flex max-w-5xl items-center gap-2 px-4 pt-3"><Link href="/univers" className="depart chaux petit ml-1.5">{t.hub.back}</Link><span className="ml-auto"><SoundSwitch /></span></div>
      </div>
      <div className="relative mx-auto max-w-5xl px-4">
        <div className="-mt-20 grid gap-6 sm:-mt-24 lg:grid-cols-[1fr_20rem] lg:items-end">
          <div><h1 className="inline-block rounded-2xl bg-[var(--nuit)] py-4 pr-6 text-[clamp(2.3rem,11vw,5.4rem)]"><Mots colors={LIME}>{t.name}</Mots></h1>
            <p className="mt-1 max-w-xl text-lg leading-snug">{t.tag}</p><p className="mt-2 font-bold text-craie-jaune">{t.hub.hello(h.me.name)} {t.hub.pick}</p></div>
          <Link href="/univers/selection/dossard" className="papier-chaux group flex items-center gap-4 px-4 py-3.5">
            <Bust look={h.me.look} className="w-16 shrink-0" />
            <span className="min-w-0 flex-1"><span className="large block text-2xl">{t.ranks[h.rank]}</span><span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-craie-2"><span className="block h-full bg-[var(--terre)]" style={{ width: `${width}%` }} /></span><span className="mt-1.5 flex justify-between text-sm font-bold"><span className="underline decoration-2 underline-offset-4">{t.hub.card}</span><span>{hoops}/{h.modes.length * 3}</span></span></span>
          </Link>
        </div>
        {erreur ? <p role="alert" className="mt-5 max-w-xl rounded-xl bg-laterite-100 px-5 py-3 font-bold text-piment-700">{erreur.slice(0, 200)}</p> : null}

        {h.live.length || h.waiting.length ? (
          <section className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {h.live.length ? <div><h2 className="text-xl">{t.hub.live}</h2><ul className="mt-2">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 border-t border-[var(--nuit3)] py-3"><Emblem mode={m.mode} className="w-11 shrink-0" /><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="depart petit mr-1.5">{t.hub.resume}</Link></li>)}</ul></div> : null}
            {h.waiting.length ? <div><h2 className="text-xl">{t.hub.waiting}</h2><ul className="mt-2">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 border-t border-[var(--nuit3)] py-3"><Emblem mode={m.mode} className="w-11 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.hub.classMatch(m.className ?? "") : t.hub.levelMatch(m.players)}</span></span><form action={joinWaitingAction} className="mr-1.5"><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><input type="hidden" name="retour" value="/univers/selection" /><button className="depart ciel petit">{t.hub.join}</button></form></li>)}</ul></div> : null}
          </section>
        ) : null}

        {GROUPS.map(([g, codes]) => {
          const modes = codes.flatMap((c) => h.modes.filter((m) => m.code === c)), [title, line] = t.hub.groups[g]!;
          return modes.length ? (
            <section key={g} className="mt-11">
              <div className="flex flex-wrap items-baseline gap-x-4"><h2 className="text-3xl sm:text-4xl">{title}</h2><p>{line}</p></div>
              <ul className="piste mt-4">
                {modes.map((m) => (
                  <li key={m.code}><Link href={`/univers/selection/${m.code}`}>
                    <Emblem mode={m.code} className="embleme" />
                    <span className="min-w-0"><span className="large block text-xl sm:text-2xl">{m.name}</span><span className="mt-0.5 block leading-snug">{t.modes[m.code]?.short}</span></span>
                    <span className="text-right"><Hoops n={m.stars} text={t.card.stars(m.stars)} className="w-5 sm:w-7" /><span className="mt-1 block text-xs max-sm:sr-only">{t.hub.played(m.played, m.won)}</span></span>
                  </Link></li>
                ))}
              </ul>
            </section>
          ) : null;
        })}

        <section className="mt-12 flex flex-wrap items-end justify-between gap-6">
          <form action={joinCodeAction} className="flex flex-wrap items-end gap-4"><input type="hidden" name="retour" value="/univers/selection" />
            <label className="font-bold">{u.portal.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC234" aria-label={u.portal.codeLabel} className="large mt-1.5 block h-12 w-44 rounded-xl bg-craie-blanche px-3 text-2xl text-encre uppercase placeholder:text-encre/30" /></label>
            <button className="depart chaux">{u.portal.join}</button></form>
          <Intro first={h.points === 0 && !h.live.length} look={h.me.look} />
        </section>
      </div>
    </main>
  );
}
