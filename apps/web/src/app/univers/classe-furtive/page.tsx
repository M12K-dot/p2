import Link from "next/link";
import { notFound } from "next/navigation";
import { joinCodeAction, joinWaitingAction } from "@/app/actions/univers";
import { SoundSwitch } from "@/components/univers/furtif/ambiance";
import { Agent, Art, Ebene, Lettres, ROOF, Star, VIGNETTE } from "@/components/univers/furtif/art";
import { Intro } from "@/components/univers/furtif/intro";
import { getU } from "@/i18n/univers-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** La salle principale : l'annexe, le soir. Chaque fenêtre allumée est un mode. */
export default async function Annexe({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, u } = await getU(), t = u.f, { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "classe-furtive", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const stars = h.modes.reduce((n, m) => n + m.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main className="relative mx-auto max-w-5xl px-4 pb-14">
      <header className="flex items-center gap-2 pt-3">
        <Link href="/univers" className="ticket encre petit">{t.hub.back}</Link>
        <span className="ml-auto"><SoundSwitch /></span>
      </header>
      <h1 className="mt-5 text-[clamp(2.4rem,11.5vw,5.6rem)]"><Lettres>{t.name}</Lettres></h1>

      <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="feuille max-w-xl px-5 py-4 sm:px-6"><p className="text-xl font-bold">{t.hub.hello(h.me.name)}</p><p className="mt-1">{t.tag} {t.hub.pick}</p><p className="mt-2 text-sm font-bold text-encre-3">{t.ebene}</p></div>
        <Link href="/univers/classe-furtive/dossier" className="group flex items-end gap-3 self-end max-sm:w-full">
          <Agent look={h.me.look} className="w-20 shrink-0 transition-transform group-hover:-translate-y-1" />
          <span className="min-w-44 flex-1 pb-1"><span className="affiche block text-2xl">{t.ranks[h.rank]}</span><span className="mt-1.5 block h-3 bg-encre p-[2px]"><span className="block h-full bg-[var(--rouge)]" style={{ width: `${width}%` }} /></span><span className="mt-1 flex items-center gap-1 text-sm font-bold underline underline-offset-4">{t.hub.file}<Star on className="ml-2 w-4" />{stars}</span></span>
        </Link>
      </div>
      {erreur ? <p role="alert" className="feuille mt-5 max-w-xl px-5 py-3 font-bold text-piment-700">{erreur.slice(0, 200)}</p> : null}

      {h.live.length || h.waiting.length ? (
        <section className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {h.live.length ? <div><h2 className="text-2xl">{t.hub.live}</h2><ul className="mt-2 space-y-2">{h.live.map((m) => <li key={m.id} className="feuille flex items-center gap-3 px-4 py-2"><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="ticket petit">{t.hub.resume}</Link></li>)}</ul></div> : null}
          {h.waiting.length ? <div><h2 className="text-2xl">{t.hub.waiting}</h2><ul className="mt-2 space-y-2">{h.waiting.map((m) => <li key={m.id} className="feuille flex items-center gap-3 px-4 py-2"><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.hub.classMatch(m.className ?? "") : t.hub.levelMatch(m.players)}</span></span><form action={joinWaitingAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="ticket petit jade">{t.hub.join}</button></form></li>)}</ul></div> : null}
        </section>
      ) : null}

      <section aria-label={t.hub.pick} className="relative mt-8">
        <div className="relative z-10 -mb-px"><Art svg={ROOF} />
          <Ebene className="absolute right-[7%] -bottom-1 hidden w-[11%] sm:block" /></div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 bg-encre px-3 pt-5 pb-9 sm:grid-cols-3 sm:gap-x-7 sm:gap-y-8 sm:px-9 sm:pt-8 nuit">
          {h.modes.map((m, i) => (
            <li key={m.code}>
              <Link href={`/univers/classe-furtive/${m.code}`} className="fenetre group">
                <span className="vitre" style={{ clipPath: ["polygon(0 6%, 50% 0, 100% 6%, 100% 100%, 0 100%)", "polygon(0 0, 100% 3%, 98% 100%, 2% 97%)", "polygon(6% 0, 94% 0, 100% 14%, 100% 100%, 0 100%, 0 14%)"][i % 3] }}>
                  <Art svg={VIGNETTE[m.code] ?? ""} className="h-full [&>svg]:h-full" /><i aria-hidden className="volet" /><i aria-hidden className="volet" />
                </span>
                <span className="mt-2 block"><span className="affiche block text-xl text-craie-jaune sm:text-2xl">{m.name}</span><span className="mt-0.5 block text-sm leading-snug">{t.modes[m.code]?.short}</span>
                  <span className="mt-1.5 flex items-center gap-0.5"><span className="sr-only">{t.file.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Star key={k} on={m.stars >= k} className={m.stars >= k ? "w-5" : "w-5 invert"} />)}<span className="ml-2 text-xs text-craie-blanche/80">{t.hub.played(m.played, m.won)}</span></span></span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="h-5 bg-[var(--rouge)]" />
      </section>

      <section className="mt-8 flex flex-wrap items-end justify-between gap-5">
        <form action={joinCodeAction} className="flex flex-wrap items-end gap-3"><input type="hidden" name="retour" value="/univers/classe-furtive" />
          <label className="font-bold">{u.portal.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC234" aria-label={u.portal.codeLabel} className="machine mt-1 block h-12 w-44 border-3 border-encre bg-white px-3 text-2xl uppercase placeholder:text-encre/30" /></label>
          <button className="ticket encre">{u.portal.join}</button></form>
        <Intro first={h.points === 0 && !h.live.length} look={h.me.look} />
      </section>
    </main>
  );
}
