import Link from "next/link";
import { notFound } from "next/navigation";
import { joinCodeAction, joinWaitingAction } from "@/app/actions/univers";
import { Accueil } from "@/components/univers/atelier-d-or/accueil";
import { SoundSwitch } from "@/components/univers/atelier-d-or/ambiance";
import { Artisan, Enseigne, Poincon, Vue } from "@/components/univers/atelier-d-or/art";
import { coins } from "@/components/univers/atelier-d-or/groupes";
import { getA } from "@/i18n/atelier-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { murDHonneur } from "@/server/univers/atelier";
import { universeHub } from "@/server/univers/catalog";

const HUB = "/univers/atelier-d-or";
/** L'accueil : cinq coins de l'atelier, trois établis dans chacun, et la salle où se joue la saison. */
export default async function Atelier({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getA(), b = t.hub, { erreur } = await searchParams;
  const [h, salle] = await Promise.all([universeHub(s.user.id, "atelier-d-or", new Date(), locale), murDHonneur(s.user.id, locale)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const poincons = h.modes.reduce((n, m) => n + m.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex items-center gap-2 pt-3"><Link href="/univers" className="lien">{b.back}</Link><span className="ml-auto"><SoundSwitch /></span></header>
      <div className="mt-3 grid gap-x-12 gap-y-6 lg:grid-cols-[1fr_22rem] lg:items-end">
        <div><h1><Enseigne wide={760} className="[&>svg]:max-h-36 sm:[&>svg]:max-h-28">{h.name}</Enseigne></h1><p className="mt-4 max-w-prose text-lg leading-snug">{t.tag}</p></div>
        <Link href={`${HUB}/coffret`} className="plaquette flex items-end gap-3 overflow-hidden pt-2 pr-4 hover:bg-[var(--color-soleil-100)]"><Artisan look={h.me.look} className="w-24 shrink-0" />
          <span className="min-w-0 flex-1 pb-3"><span className="block text-sm">{b.hello(h.me.name)}</span><span className="filigrane block text-2xl">{t.ranks[h.rank]}</span><span className="mt-1.5 block h-3 overflow-hidden rounded-full border-2 border-[var(--bord)] bg-[var(--lilas)]"><span className="block h-full bg-[var(--safran)]" style={{ width: `${width}%` }} /></span><span className="mt-1.5 flex items-center gap-1.5 text-sm font-bold"><span className="underline decoration-[var(--fil)] decoration-2 underline-offset-4">{b.file}</span><Poincon on className="ml-auto w-6" />{poincons}</span></span></Link>
      </div>
      {erreur ? <p role="alert" className="mt-6 max-w-xl rounded-lg bg-[var(--vermillon)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : null}

      {h.live.length || h.waiting.length ? <section className="plaquette mt-7 grid gap-x-10 gap-y-5 px-5 py-4 sm:grid-cols-2">
        {h.live.length ? <div><h2 className="text-xl">{b.live}</h2><ul className="divide-y-2 divide-[var(--lilas)]">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="petale petit">{b.resume}</Link></li>)}</ul></div> : null}
        {h.waiting.length ? <div><h2 className="text-xl">{b.waiting}</h2><ul className="divide-y-2 divide-[var(--lilas)]">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? b.classMatch(m.className ?? "") : b.levelMatch(m.players)}</span></span><form action={joinWaitingAction}><input type="hidden" name="retour" value={HUB} /><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="petale jade petit">{b.join}</button></form></li>)}</ul></div> : null}
      </section> : null}

      <h2 className="mt-9 text-3xl">{b.pick}</h2>
      {coins(h.modes).map((g) => (
        <section key={g.no} className="mt-7 grid gap-x-8 gap-y-3 lg:grid-cols-[11rem_1fr]">
          <div className="lg:pt-2"><h3 className="text-2xl text-[var(--cobalt)]">{t.groupes[g.no]!.t}</h3><p className="text-[0.95rem] leading-snug">{t.groupes[g.no]!.x}</p></div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-6">{g.modes.map((m, i) => <li key={m.code} className={i === 0 ? "max-sm:col-span-2" : ""}>
            <Link href={`${HUB}/${m.code}`} className="group block !min-h-0"><Vue mode={m.code} className="transition-transform duration-200 group-hover:-translate-y-1 motion-reduce:transform-none" /><span className="filigrane mt-2.5 block text-lg leading-tight sm:text-xl">{m.name}</span><span className="mt-0.5 block text-sm leading-snug">{t.modes[m.code]?.short}</span>
              <span className="mt-1 flex flex-wrap items-center gap-1"><span className="sr-only">{t.file.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Poincon key={k} on={m.stars >= k} className="w-5" />)}<span className="ml-1 text-xs whitespace-nowrap text-encre-2 max-sm:ml-0">{b.played(m.played, m.won)}</span></span></Link></li>)}</ul>
        </section>
      ))}

      <Link href={`${HUB}/salle`} className="plaquette sombre mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 sm:px-7"><Poincon on className="w-14" /><span className="min-w-0 flex-1 basis-60"><span className="filigrane block text-2xl">{b.salle}</span><span className="block leading-snug">{b.salleHint}</span></span><span className="leading-snug"><b className="filigrane block text-lg text-[var(--safran2)]">{t.salle.season(salle.no, salle.semaine, salle.semaines)}</b>{salle.titre ? (salle.titre.moi ? t.salle.mine : t.salle.holder(salle.titre.nom)) : t.salle.free}</span></Link>

      <section className="mt-10 flex flex-wrap items-end justify-between gap-6">
        <form action={joinCodeAction} className="flex flex-wrap items-end gap-3"><input type="hidden" name="retour" value={HUB} /><label className="font-bold">{b.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={b.codeLabel} className="filigrane mt-1 block h-12 w-44 rounded-xl border-[3px] border-[var(--fil)] bg-white px-3 text-2xl uppercase" /></label><button className="petale">{b.joinCode}</button></form>
        <Accueil first={h.points === 0 && !h.live.length} />
      </section>
    </main>
  );
}
