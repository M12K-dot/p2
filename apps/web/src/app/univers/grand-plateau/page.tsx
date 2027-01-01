import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/grand-plateau/ambiance";
import { Art, Joueur, Medaille, VUES, cover, decor } from "@/components/univers/grand-plateau/art";
import { Histoire } from "@/components/univers/grand-plateau/histoire";
import { getP } from "@/i18n/plateau-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";
import { rejoindreAttente, rejoindreParCode } from "./actions";

/** L'accueil du Plateau : le sable au matin, puis quinze dalles en terrasse. */
export default async function GrandPlateau({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, p } = await getP(), t = p.hub, { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "grand-plateau", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const medals = h.modes.reduce((n, m) => n + m.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100;
  return (
    <main className="pb-16">
      <div className="relative isolate overflow-hidden">
        <Art svg={cover(decor("matin")).replace("xMidYMid", "xMidYMax")} className="absolute inset-x-0 top-0 bottom-16 -z-10 lg:bottom-0 [&>svg]:h-full" />
        <div className="mx-auto max-w-6xl px-4 pb-8 sm:pb-12">
          <header className="flex items-center gap-2 pt-3"><Link href="/univers" className="lien">{t.back}</Link><span className="ml-auto"><SoundSwitch /></span></header>
          <div className="mt-3 grid gap-5 lg:grid-cols-[1fr_22rem] lg:items-center">
            <div className="dalle px-5 py-5 sm:px-8 sm:py-7"><h1 className="grave text-[clamp(2.6rem,11vw,4.6rem)]">{p.name}</h1><p className="mt-3 max-w-prose text-lg leading-snug">{p.tag}</p></div>
            <div aria-hidden className="h-40 sm:h-64 lg:order-last lg:col-span-2 lg:h-60" />
            <Link href="/univers/grand-plateau/cairn" className="dalle flex items-center gap-3 px-4 py-3 transition-transform hover:-translate-y-1"><Joueur look={h.me.look} className="w-24 shrink-0" />
              <span className="min-w-0 flex-1"><span className="block text-sm">{t.hello(h.me.name)}</span><span className="taille block text-2xl">{p.ranks[h.rank]}</span><span className="mt-2 block h-2.5 overflow-hidden rounded-full bg-[#dcc597] shadow-[inset_0_2px_3px_rgb(84_50_31/0.4)]"><span className="block h-full bg-[var(--or)]" style={{ width: `${width}%` }} /></span><span className="mt-1.5 flex items-center gap-1.5 text-sm font-bold"><span className="underline decoration-[var(--braise)] decoration-2 underline-offset-4">{t.file}</span><Medaille on className="ml-auto w-7" />{medals}</span></span></Link>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4">
        {erreur ? <p role="alert" className="mt-5 max-w-xl rounded-lg bg-[var(--braise)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : null}
        {h.live.length || h.waiting.length ? <section className="dalle mt-6 grid gap-x-10 gap-y-5 px-5 py-4 sm:grid-cols-2">
          {h.live.length ? <div><h2 className="text-xl">{t.live}</h2><ul className="divide-y divide-[var(--color-trait)]">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="poli petit">{t.resume}</Link></li>)}</ul></div> : null}
          {h.waiting.length ? <div><h2 className="text-xl">{t.waiting}</h2><ul className="divide-y divide-[var(--color-trait)]">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.classMatch(m.className ?? "") : t.levelMatch(m.players)}</span></span><form action={rejoindreAttente}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="poli sombre petit">{t.join}</button></form></li>)}</ul></div> : null}
        </section> : null}
        <section aria-labelledby="plateaux" className="mt-9"><h2 id="plateaux" className="text-3xl">{t.pick}</h2>
          <ul className="terrasse mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5 lg:pb-10">
            {h.modes.map((m) => <li key={m.code}><Link href={`/univers/grand-plateau/${m.code}`} className="tuile dalle">
              <Art svg={VUES[m.code] ?? ""} className="vue" />
              <span className="block px-3 pt-2.5 pb-3"><span className="taille block text-[1.08rem] sm:text-lg">{m.name}</span><span className="mt-1 block text-sm leading-snug">{p.modes[m.code]?.short}</span>
                <span className="mt-2 flex items-center gap-0.5"><span className="sr-only">{p.file.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Medaille key={k} on={m.stars >= k} className="w-6" />)}</span><span className="mt-1 block text-xs text-encre-2">{t.played(m.played, m.won)}</span></span>
            </Link></li>)}
          </ul>
        </section>
        <section className="mt-10 flex flex-wrap items-end justify-between gap-6">
          <form action={rejoindreParCode} className="flex flex-wrap items-end gap-3"><label className="font-bold">{t.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={t.codeLabel} className="creux taille mt-1 !h-12 w-44 text-2xl uppercase" /></label><button className="poli">{t.joinCode}</button></form>
          <Histoire first={h.points === 0 && !h.live.length} look={h.me.look} />
        </section>
      </div>
    </main>
  );
}
