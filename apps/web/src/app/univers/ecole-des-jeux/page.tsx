import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { joinCodeAction, joinWaitingAction, watchAction } from "@/app/actions/univers";
import { SonsReglage } from "@/components/univers/ecole-des-jeux/ambiance";
import { Art, Etoile, FAMILLES, Insigne, Visage, fronton, vignette, type Famille } from "@/components/univers/ecole-des-jeux/art";
import { pl } from "@/components/univers/ecole-des-jeux/narration";
import { mets } from "@/i18n/ecole";
import { getE } from "@/i18n/ecole-server";
import { getU } from "@/i18n/univers-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub, watchables } from "@/server/univers/catalog";
import { palmares } from "@/server/univers/saisons";

const RETOUR = "/univers/ecole-des-jeux";
/** Le hall du lycée : qui l'on est, ce qui attend, les quinze salles, et comment l'endroit marche. */
export default async function Hall({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getE(), { u } = await getU(), h = t.hub, { erreur } = await searchParams, now = new Date();
  const [hub, voir, pal] = await Promise.all([universeHub(s.user.id, "ecole-des-jeux", now, locale), watchables(s.user.id, "ecole-des-jeux", now, locale), palmares(s.user.id, "ecole-des-jeux", now, locale, 5)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const width = hub.to ? Math.round(((hub.points - hub.from) / (hub.to - hub.from)) * 100) : 100, order = Object.keys(t.modes);
  const ligne = (key: string, titre: string, sous: ReactNode, geste: ReactNode) => <li key={key} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-trait py-2.5"><span className="min-w-40 flex-1 leading-tight"><b>{titre}</b>{sous ? <span className="block text-sm">{sous}</span> : null}</span>{geste}</li>;
  return (
    <main>
      <header className="laque relative isolate overflow-hidden">
        <Art svg={fronton()} className="absolute inset-0 -z-10 opacity-50 md:opacity-100 [&>svg]:h-full" />
        <div className="mx-auto max-w-6xl px-4 pb-12">
          <div className="flex items-center pt-2"><Link href="/univers" className="lien">{h.back}</Link><span className="ml-auto"><SonsReglage sombre /></span></div>
          <h1 className="mt-7 max-w-[13ch] text-[clamp(2.4rem,9vw,5rem)]">{t.name}</h1>
          <p className="mt-4 max-w-xl text-lg leading-snug">{t.presentation}</p>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-16">
        <section className="feuillet relative -mt-6 grid gap-x-8 gap-y-5 px-5 py-5 sm:grid-cols-[auto_1fr] sm:px-7 lg:grid-cols-[auto_1fr_auto] lg:items-center">
          <Visage look={hub.me.look} className="w-20 sm:w-24" />
          <div className="min-w-0">
            <p className="text-lg font-bold">{mets(h.hello, { a: hub.me.name })}</p>
            <p className="titre text-2xl">{t.ranks[hub.rank]}</p>
            <div className="mt-2 h-2.5 max-w-md bg-[var(--papier2)] p-[2px]"><span className="block h-full bg-[var(--vert)]" style={{ width: `${width}%` }} /></div>
            <p className="mt-1 text-sm">{pl(t, h.points, hub.points)}{pal ? <>. {mets(h.jour, { a: pal.jour.done, b: pal.jour.max })}.</> : null}</p>
            {pal?.siege ? <p className="mt-2 font-bold text-[var(--prune)]">{h.siege[pal.siege]} <span className="font-normal text-encre">{h.siegeNote}</span></p> : null}
          </div>
          <nav className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1 lg:flex-col"><Link href={`${RETOUR}/classement`} className="plaque petite">{h.palmares}</Link><Link href={`${RETOUR}/registre`} className="plaque pale petite">{h.registre}</Link><Link href={`${RETOUR}/vitrine`} className="plaque pale petite">{h.vitrine}{pal ? `, ${pl(t, h.cauris, pal.bourse.balance)}` : ""}</Link></nav>
        </section>
        {erreur ? <p role="alert" className="feuillet mt-5 max-w-2xl border-l-4 border-[var(--prune)] px-5 py-3 font-bold">{erreur.slice(0, 200)}</p> : null}
        {pal?.evenements.length ? <ul className="mt-5 space-y-2">{pal.evenements.map((e) => <li key={e.nom} className="laque px-5 py-3"><b className="text-[var(--or)]">{e.nom}</b>{t.colon}{mets(h.bonus, { n: e.bonus })}{e.modes.length ? `, ${hub.modes.filter((m) => e.modes.includes(m.code)).map((m) => m.name).join(", ")}` : ""}.</li>)}</ul> : null}

        {hub.live.length || hub.waiting.length ? (
          <section className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
            {hub.live.length ? <div><h2 className="text-xl">{h.reprendre}</h2><ul className="mt-2 border-t-2 border-encre">{hub.live.map((m) => ligne(m.id, m.name, null, <Link href={`/univers/partie/${m.id}`} className="plaque petite">{h.resume}</Link>))}</ul></div> : null}
            {hub.waiting.length ? <div><h2 className="text-xl">{h.attend}</h2><ul className="mt-2 border-t-2 border-encre">{hub.waiting.map((m) => ligne(m.id, m.name, m.kind === "CLASS" ? mets(h.classe, { a: m.className ?? "" }) : pl(t, h.niveau, m.players), <form action={joinWaitingAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><input type="hidden" name="retour" value={RETOUR} /><button className="plaque prune petite">{h.join}</button></form>))}</ul></div> : null}
          </section>
        ) : null}

        <h2 className="mt-11 text-3xl">{h.salles}</h2>
        {(Object.keys(FAMILLES) as Famille[]).map((f) => { const rooms = hub.modes.filter((m) => (FAMILLES[f] as readonly string[]).includes(m.code)); return rooms.length ? (
          <section key={f} className="mt-6"><h3 className="border-b border-encre pb-1.5 text-lg">{h.familles[f]}</h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rooms.map((m) => (
              <li key={m.code}><Link href={`${RETOUR}/${m.code}`} className="billet">
                <Art svg={vignette(m.code)} className="min-h-36 overflow-hidden [&>svg]:h-full" />
                <span className="flex min-w-0 flex-col py-3.5 pr-4 pl-4"><span className="text-xs font-bold text-encre-3">{mets(h.salle!, { n: order.indexOf(m.code) + 1 })}</span><span className="titre mt-0.5 text-lg">{m.name}</span><span className="mt-1 text-sm leading-snug">{t.modes[m.code]?.court}</span>
                  <span className="mt-auto flex items-center gap-0.5 pt-2.5"><span className="sr-only">{pl(t, h.etoiles, m.stars)}</span>{[1, 2, 3].map((k) => <Etoile key={k} on={m.stars >= k} className="w-4" />)}<span className="ml-2 text-xs">{m.played ? `${pl(t, h.jouee, m.played)}, ${pl(t, h.gagnees, m.won)}` : h.jamais}</span></span></span>
              </Link></li>
            ))}</ul></section>
        ) : null; })}

        <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <section><h2 className="text-2xl">{h.regarder}</h2>
            {voir.length ? <ul className="mt-2 border-t-2 border-encre">{voir.map((m) => ligne(m.id, m.name, `${pl(t, h.joueurs, m.players)}, ${pl(t, h.regards, m.watchers)}`, <form action={watchAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="retour" value={RETOUR} /><button className="plaque pale petite">{h.voir}</button></form>))}</ul> : <p className="mt-2">{h.regarderVide}</p>}
            <div className="mt-5 flex flex-wrap gap-6">{([[joinCodeAction, u.portal.code, u.portal.join, "jouer"], [watchAction, h.codeVoir, h.voir, "voir"]] as const).map(([action, label, geste, k]) => <form key={k} action={action} className="flex items-end gap-2"><input type="hidden" name="retour" value={RETOUR} /><label className="text-sm font-bold">{label}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={`${label}, ${u.portal.codeLabel}`} className="mono mt-1 block h-12 w-36 border-[1.5px] border-encre bg-white px-3 text-xl font-bold uppercase" /></label><button className="plaque petite">{geste}</button></form>)}</div>
          </section>
          {pal ? <section><h2 className="text-2xl">{h.palmares}</h2><p className="mt-1 text-sm">{pl(t, mets(h.saison, { a: pal.saison.name, n: "{n}" }), pal.saison.days)}</p>
            {pal.table.length ? <ol className="mt-2 border-t-2 border-encre">{pal.table.map((x) => <li key={x.rank} className={`flex items-center gap-3 border-b border-trait py-1.5 pr-2 ${x.me ? "bg-[#d2e6d8]" : ""}`}><span className="titre w-8 text-center">{x.rank}</span><Visage look={x.look} className="w-9" /><span className="min-w-0 flex-1 font-bold">{x.name}</span>{x.insigne ? <Insigne code={x.insigne} className="w-8" /> : null}<span className="tabular-nums">{x.points}</span></li>)}</ol> : <p className="mt-2">{t.palmares.vide}</p>}
            <Link href={`${RETOUR}/classement`} className="lien">{t.palmares.title}</Link></section> : null}
        </div>
        <section className="mt-12 max-w-3xl"><h2 className="text-2xl">{h.regles}</h2><ul className="mt-3 space-y-2.5">{t.serment.map((x) => <li key={x} className="border-l-4 border-[var(--laiton)] pl-4 leading-snug">{x}</li>)}</ul></section>
      </div>
    </main>
  );
}
