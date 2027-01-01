import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/cites-libres/ambiance";
import { Art, Blason, Etoile, Joueur, VUES, archipel, cover } from "@/components/univers/cites-libres/art";
import { Histoire } from "@/components/univers/cites-libres/histoire";
import { jourDe } from "@/components/univers/cites-libres/monde";
import { getC } from "@/i18n/cites-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";
import { vueMonde } from "@/server/univers/cites/monde";
import { rejoindreAttente, rejoindreParCode } from "./actions";

/** Les quinze modes, rangés par quartier de la cité. */
const QUARTIERS = [["la-guilde", "le-gouvernement", "le-conseil-des-guildes", "la-revolution"], ["le-marche-mondial", "l-economie-du-monde", "la-diplomatie", "les-missions-collectives"], ["la-conquete-des-territoires", "les-guerres-de-guildes", "la-grande-menace"], ["la-construction-de-ville", "les-classes-de-personnages", "les-saisons-du-monde", "le-monde-vivant"]];
/** L'accueil : l'archipel au soir, le monde de la semaine, puis les quartiers. */
export default async function CitesLibres({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, p } = await getC(), t = p.hub, { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "cites-libres", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }), m = await vueMonde(s.user.id, "niveau");
  const medals = h.modes.reduce((n, x) => n + x.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100, mine = m?.moi ? m.guildes[m.moi.cite]! : null, ouvertes = m?.moi ? Object.entries(m.moi.options).filter(([k, o]) => o.length && m.moi!.bulletins[k as "loi"] === undefined).length : 0;
  return (
    <main className="pb-16">
      <div className="relative isolate overflow-hidden">
        <Art svg={cover(archipel("soir"))} className="absolute inset-x-0 top-0 -z-10 h-[21rem] sm:h-[31rem] [&>svg]:h-full" />
        <div className="mx-auto max-w-6xl px-4">
          <header className="flex items-center gap-2 pt-3 text-[var(--creme)]"><Link href="/univers" className="lien bg-[#2f2557]/85 px-3">{t.back}</Link><span className="ml-auto bg-[#2f2557]/85"><SoundSwitch /></span></header>
          <h1 className="decoupe mt-44 text-[clamp(3rem,13vw,7rem)] sm:mt-64">{p.name}</h1>
          <p className="mt-6 max-w-prose text-lg leading-snug font-semibold sm:mt-8">{p.tag}</p>
          <div className="mt-6 grid gap-6 pr-2 lg:grid-cols-[1.5fr_1fr]">
            {m ? <section className="bloc nuit flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4" aria-label={t.monde}>
              {mine ? <Blason e={mine.ens} className="w-14" /> : null}
              <div className="min-w-52 flex-1"><p className="text-sm">{t.monde}</p><p className="titre text-2xl">{mine ? p.mots.guilde(mine.ens) : p.monde.niveau(m.nom)}</p><p className="mt-1 leading-snug">{m.pause ? p.monde.pause : p.monde.semaine(m.semaine, jourDe(m.fin, locale))} {mine ? t.decisions(ouvertes) : t.sansGuilde}</p></div>
              <Link href={mine ? "/univers/cites-libres/monde" : "/univers/cites-libres/guilde"} className="planche or">{mine ? t.ouvrir : p.guilde.choisir}</Link></section> : null}
            <Link href="/univers/cites-libres/passeport" className="bloc flex items-center gap-3 px-4 py-3"><Joueur look={h.me.look} className="w-16 shrink-0" />
              <span className="min-w-0 flex-1"><span className="block text-sm">{t.hello(h.me.name)}</span><span className="titre block text-2xl">{p.ranks[h.rank]}</span><span className="jauge mt-2"><i style={{ width: `${width}%` }} /></span><span className="mt-1.5 flex items-center gap-1.5 text-sm font-bold"><span className="underline decoration-[var(--corail)] decoration-2 underline-offset-4">{t.file}</span><Etoile on className="ml-auto w-6" />{medals}</span></span></Link>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4">
        {erreur ? <p role="alert" className="mt-6 max-w-xl bg-[var(--braise)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : null}
        {h.live.length || h.waiting.length ? <section className="bloc clair mt-8 mr-2 grid gap-x-10 gap-y-5 px-5 py-4 sm:grid-cols-2">
          {h.live.length ? <div><h2 className="text-xl">{t.live}</h2><ul className="divide-y divide-[var(--color-trait)]">{h.live.map((x) => <li key={x.id} className="flex items-center gap-3 py-2.5"><span className="min-w-0 flex-1 font-bold">{x.name}</span><Link href={`/univers/partie/${x.id}`} className="planche petite">{t.resume}</Link></li>)}</ul></div> : null}
          {h.waiting.length ? <div><h2 className="text-xl">{t.waiting}</h2><ul className="divide-y divide-[var(--color-trait)]">{h.waiting.map((x) => <li key={x.id} className="flex items-center gap-3 py-2.5"><span className="min-w-0 flex-1 leading-tight"><b>{x.name}</b><span className="block text-sm">{x.kind === "CLASS" ? t.classMatch(x.className ?? "") : t.levelMatch(x.players)}</span></span><form action={rejoindreAttente}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="kind" value={x.kind} /><button className="planche indigo petite">{t.join}</button></form></li>)}</ul></div> : null}
        </section> : null}
        {QUARTIERS.map((codes, q) => { const list = codes.flatMap((c) => h.modes.filter((x) => x.code === c)); return list.length ? <section key={q} aria-labelledby={`q${q}`} className="mt-11"><h2 id={`q${q}`} className="text-3xl">{t.quartiers[q]![0]}</h2><p className="text-encre-2">{t.quartiers[q]![1]}</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-6 pr-2 lg:grid-cols-4">{list.map((x) => <li key={x.code}><Link href={`/univers/cites-libres/${x.code}`} className="bloc clair block h-full"><Art svg={VUES[x.code] ?? ""} />
            <span className="block px-3 pt-2.5 pb-3"><span className="titre block text-[1.06rem] sm:text-xl">{x.name}</span><span className="mt-1 block text-sm leading-snug">{p.modes[x.code]?.short}</span><span className="mt-2 flex items-center gap-0.5"><span className="sr-only">{p.file.stars(x.stars)}</span>{[1, 2, 3].map((k) => <Etoile key={k} on={x.stars >= k} className="w-5" />)}</span><span className="mt-1 block text-xs text-encre-2">{t.played(x.played, x.won)}</span></span></Link></li>)}</ul></section> : null; })}
        <section className="mt-12 flex flex-wrap items-end justify-between gap-6">
          <form action={rejoindreParCode} className="flex flex-wrap items-end gap-3"><label className="font-bold">{t.code}<input name="code" type="text" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={t.codeLabel} className="carte titre mt-1 !h-12 !w-44 text-2xl uppercase" /></label><button className="planche">{t.joinCode}</button></form>
          <Histoire first={h.points === 0 && !h.live.length} look={h.me.look} />
        </section>
      </div>
    </main>
  );
}
