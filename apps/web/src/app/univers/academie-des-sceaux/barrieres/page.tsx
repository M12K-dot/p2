import Link from "next/link";
import { notFound } from "next/navigation";
import { colonie, domeSvg } from "@p2/game/src/academie-des-sceaux/colonies";
import type { sceaux } from "@p2/pedagogy";
import { codeCampagneAction, entrerCampagneAction } from "@/app/actions/barrieres";
import { Son } from "@/components/univers/academie-des-sceaux/ambiance";
import { Art, plein } from "@/components/univers/academie-des-sceaux/art";
import { Ouvrir } from "@/components/univers/academie-des-sceaux/campagne/ouvrir";
import { getA } from "@/i18n/univers-academie-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { campagnesDe, type Affiche } from "@/server/univers/barrieres/campagnes";
import { choicesFor, modeSheet } from "@/server/univers/catalog";

const ICI = "/univers/academie-des-sceaux";
/** Les grandes campagnes : celles où l'on joue, celles qu'on peut rejoindre, et la sienne à ouvrir. */
export default async function Campagnes({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, a: t } = await getA(), { erreur } = await searchParams, c = t.loi.campagne, l = c.liste;
  const [sheet, subjects, list] = await Promise.all([modeSheet(s.user.id, "academie-des-sceaux", "la-loi-des-barrieres", locale), choicesFor(s.user.id, locale), campagnesDe(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const miennes = list.filter((x) => x.inscrit || (x.points !== null && x.status === "FINIE")), ouvertes = list.filter((x) => !miennes.includes(x) && x.status !== "FINIE"), jour = (d: string) => new Date(d).toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", { timeZone: "Africa/Douala", weekday: "long", day: "numeric", month: "long" });
  const Carton = ({ x }: { x: Affiche }) => (
    <li className="rounded-[1.75rem] bg-[rgb(23_80_78/0.42)] px-5 py-4">
      <div className="flex items-end gap-1 overflow-hidden" aria-hidden>{x.colonies.slice(0, 6).map((k) => <Art key={k} svg={domeSvg(k as sceaux.loi.Colonie)} className="w-14 sm:w-16" />)}</div>
      <p className="ample mt-2 text-xl leading-tight">{x.name}</p>
      <p className="doux mt-1 text-sm">{[c.formats[x.format], x.status === "FINIE" ? l.finie : x.status === "PREPAREE" ? l.debut(jour(x.debut)) : l.jour(x.jour, x.jours), l.joueurs(x.joueurs), ...(x.points === null ? [] : [l.points(x.points)])].join(" · ")}</p>
      {x.attend ? <p className="mt-2 font-semibold text-[var(--aube)]">{l.attend(x.attend)}</p> : null}
      {x.status === "PREPAREE" ? null : x.inscrit || x.status === "FINIE" ? <Link href={`${ICI}/barrieres/${x.id}`} className="galet petit mt-3">{x.status === "FINIE" ? l.voirFin : l.reprendre}</Link> : <form action={entrerCampagneAction}><input type="hidden" name="id" value={x.id} /><button className="galet aube petit mt-3">{x.points === null ? l.entrer : l.revenir}</button></form>}
    </li>
  );
  return (
    <main>
      <div className="relative isolate overflow-hidden">
        <Art svg={plein(colonie("racines", 1200, 520, 400), "xMidYMax")} className="absolute inset-0 -z-20 [&>svg]:h-full" /><div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(6_26_29/0.72),rgb(6_26_29/0.25)_55%,#061a1d)]" />
        <div className="mx-auto max-w-6xl px-4 pt-3 pb-9 sm:px-6"><header className="flex items-center"><Link href={ICI} className="galet creux petit">{t.name}</Link><Son className="ml-auto" /></header><h1 className="mt-14 max-w-3xl text-[clamp(2.4rem,9vw,4.8rem)]">{sheet.name}</h1><p className="mt-4 max-w-xl text-lg leading-snug [text-shadow:0_1px_12px_#061a1d]">{c.accroche}</p></div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-9 px-4 pt-2 pb-16 sm:px-6 lg:grid-cols-[1fr_26rem] lg:grid-rows-[auto_1fr] lg:items-start">
        <div className="min-w-0 space-y-9">
          {erreur ? <p role="alert" className="rounded-2xl bg-[#fbd9cb] px-5 py-3 font-semibold text-[#6d2410]">{erreur.slice(0, 200)}</p> : null}
          {miennes.length ? <section><h2 className="text-2xl">{l.miennes}</h2><ul className="mt-4 grid gap-4 sm:grid-cols-2">{miennes.map((x) => <Carton key={x.id} x={x} />)}</ul></section> : null}
          {ouvertes.length ? <section><h2 className="text-2xl">{l.ouvertes}</h2><ul className="mt-4 grid gap-4 sm:grid-cols-2">{ouvertes.map((x) => <Carton key={x.id} x={x} />)}</ul></section> : null}
          {list.length ? null : <p className="doux max-w-prose leading-snug">{l.aucune}</p>}
        </div>
        <div className="space-y-6 lg:row-span-2">
          <form action={codeCampagneAction} className="flex flex-wrap items-end gap-3"><label>{l.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC234" aria-label={t.hub.codeLabel} className="champ mt-2 block" /></label><button className="galet creux">{t.hub.joinCode}</button></form>
          <Ouvrir subjects={subjects} />
          <p className="leading-snug"><Link href={`${ICI}/la-loi-des-barrieres`} className="lien">{l.rapide}</Link><span className="doux block text-sm">{l.rapideNote}</span></p>
        </div>
        <section><h2 className="text-2xl">{c.regles.titre}</h2><ol className="mt-4 max-w-prose space-y-3">{c.regles.liste.map((x, i) => <li key={x} className="flex gap-4 leading-snug"><span className="ample w-6 shrink-0 text-xl text-[var(--citron)]">{i + 1}</span><span>{x}</span></li>)}</ol></section>
      </div>
    </main>
  );
}
