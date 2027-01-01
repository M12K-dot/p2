import Link from "next/link";
import { notFound } from "next/navigation";
import { joinCodeAction, joinWaitingAction } from "@/app/actions/univers";
import { Son } from "@/components/univers/academie-des-sceaux/ambiance";
import { Art, Eleve, Fleur, Maitre, Portail, paysage, plein } from "@/components/univers/academie-des-sceaux/art";
import { Intro } from "@/components/univers/academie-des-sceaux/intro";
import { getA } from "@/i18n/univers-academie-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const ICI = "/univers/academie-des-sceaux";
/** La concession, au crépuscule. Chaque portail est un mode ; ses trois arcs s'allument avec les étoiles. */
export default async function Concession({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, a: t } = await getA(), { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "academie-des-sceaux", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const stars = h.modes.reduce((n, m) => n + m.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main>
      <div className="relative isolate overflow-hidden">
        <Art svg={plein(paysage(1200, 640), "xMidYMax")} className="absolute inset-0 -z-20 [&>svg]:h-full" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(6_26_29/0.55),transparent_45%,transparent_78%,#061a1d)]" />
        <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-6">
          <header className="flex items-center"><Link href="/univers" className="galet creux petit">{t.hub.back}</Link><Son className="ml-auto" /></header>
          <div className="relative flex min-h-[25rem] flex-col justify-center py-8 sm:min-h-[29rem]">
            <h1 className="max-w-3xl text-[clamp(2.7rem,10.5vw,6rem)]">{t.name}</h1>
            <p className="mt-4 max-w-md text-lg leading-snug [text-shadow:0_1px_12px_#061a1d]">{t.tag}</p>
            <div className="absolute right-0 -bottom-2 hidden w-36 lg:block xl:w-44"><Maitre /></div>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <Link href={`${ICI}/carnet`} className="voile group flex items-center gap-4 py-4 pr-6 pl-4 sm:max-w-xl">
          <span className="block w-20 shrink-0 overflow-hidden rounded-full bg-[var(--sarcelle)] px-1.5 pt-2"><Eleve look={h.me.look} className="aspect-square overflow-hidden transition-transform group-hover:-translate-y-1" /></span>
          <span className="min-w-0 flex-1"><span className="doux block text-sm">{t.hub.hello(h.me.name)}</span><span className="ample block text-xl sm:text-2xl">{t.ranks[h.rank]}</span><span className="mt-2 block h-2 overflow-hidden rounded-full bg-[var(--abysse)]"><span className="block h-full rounded-full bg-[var(--citron)]" style={{ width: `${width}%` }} /></span><span className="mt-1.5 flex items-center text-sm"><span className="underline decoration-[var(--aube)] underline-offset-4">{t.hub.file}</span><Fleur on className="ml-4 w-5" /><span className="ml-1">{stars}</span></span></span>
        </Link>
        {erreur ? <p role="alert" className="mt-5 max-w-xl rounded-2xl bg-[#fbd9cb] px-5 py-3 font-semibold text-[#6d2410]">{erreur.slice(0, 200)}</p> : null}

        {h.live.length || h.waiting.length ? (
          <section className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {h.live.length ? <div><h2 className="text-xl">{t.hub.live}</h2><ul className="mt-3 space-y-2">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 rounded-full bg-[rgb(23_80_78/0.5)] py-1.5 pr-1.5 pl-5"><span className="min-w-0 flex-1 truncate">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="galet petit">{t.hub.resume}</Link></li>)}</ul></div> : null}
            {h.waiting.length ? <div><h2 className="text-xl">{t.hub.waiting}</h2><ul className="mt-3 space-y-2">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 rounded-full bg-[rgb(23_80_78/0.5)] py-1.5 pr-1.5 pl-5"><span className="min-w-0 flex-1 leading-tight">{m.name}<span className="doux block text-sm">{m.kind === "CLASS" ? t.hub.classMatch(m.className ?? "") : t.hub.levelMatch(m.players)}</span></span><form action={joinWaitingAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><input type="hidden" name="retour" value={ICI} /><button className="galet aube petit">{t.hub.join}</button></form></li>)}</ul></div> : null}
          </section>
        ) : null}

        <section aria-label={t.hub.pick} className="mt-10">
          <ul className="flex flex-wrap justify-center gap-x-[4%] gap-y-8 sm:gap-x-[5%] sm:gap-y-10">
            {h.modes.map((m, i) => (
              <li key={m.code} className={i % 2 ? "w-[46%] max-sm:mt-10 sm:mt-14 sm:w-[28%]" : "w-[46%] sm:w-[28%]"}>
                <Link href={`${ICI}/${m.code}`} className="portail">
                  <Portail mode={m.code} stars={m.stars} />
                  <span className="ample mt-3 block text-[1.12rem] !font-medium sm:text-2xl">{m.name}</span>
                  <span className="doux mt-1 block text-sm leading-snug sm:text-base">{t.modes[m.code]?.short}</span>
                  <span className="mt-1 block text-xs text-[var(--aube)]"><span className="sr-only">{t.file.stars(m.stars)}. </span>{t.hub.played(m.played, m.won)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 flex flex-wrap items-end justify-between gap-6 border-t border-[rgb(143_192_178/0.3)] pt-7">
          <form action={joinCodeAction} className="flex flex-wrap items-end gap-3"><input type="hidden" name="retour" value={ICI} />
            <label>{t.hub.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC234" aria-label={t.hub.codeLabel} className="champ mt-2 block" /></label>
            <button className="galet creux">{t.hub.joinCode}</button></form>
          <Intro first={h.points === 0 && !h.live.length} look={h.me.look} />
        </section>
      </div>
    </main>
  );
}
