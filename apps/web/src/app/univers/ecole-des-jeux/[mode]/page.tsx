import Link from "next/link";
import { notFound } from "next/navigation";
import { SonsReglage } from "@/components/univers/ecole-des-jeux/ambiance";
import { Art, vignette } from "@/components/univers/ecole-des-jeux/art";
import { Prepare } from "@/components/univers/ecole-des-jeux/prepare";
import { mets } from "@/i18n/ecole";
import { getE } from "@/i18n/ecole-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { palmares } from "@/server/univers/saisons";
import { studentOf } from "@/server/univers/service";

/** Une salle : ce qu'on y joue, ses règles, et la fiche d'inscription. */
export default async function Salle({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getE(), text = Object.hasOwn(t.modes, mode) ? t.modes[mode] : undefined, p = t.prep;
  if (!text) notFound();
  const [sheet, subjects, st, pal] = await Promise.all([modeSheet(s.user.id, "ecole-des-jeux", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id), palmares(s.user.id, "ecole-des-jeux", new Date(), locale, 1)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="pb-16">
      <header className="laque relative isolate overflow-hidden">
        <Art svg={vignette(mode, 1200, 380)} className="absolute inset-y-0 right-0 left-1/3 -z-10 opacity-25 [mask-image:linear-gradient(90deg,transparent,#000_30%)] sm:left-1/2 sm:opacity-60 [&>svg]:h-full" />
        <div className="mx-auto max-w-6xl px-4 pb-9"><div className="flex items-center pt-2"><Link href="/univers/ecole-des-jeux" className="lien">{t.name}</Link><span className="ml-auto"><SonsReglage sombre /></span></div>
          <h1 className="rideau mt-8 text-[clamp(2.1rem,7.5vw,4.2rem)]">{sheet.name}</h1><p className="mt-3 max-w-xl text-lg leading-snug">{text.intro}</p><a href="#fiche" className="plaque prune mt-5 lg:!hidden">{p.title}</a></div>
      </header>
      <div className="mx-auto mt-8 grid max-w-6xl gap-x-12 gap-y-9 px-4 lg:grid-cols-[1fr_26rem] lg:items-start">
        <section>
          <h2 className="text-2xl">{p.rules}</h2>
          <ol className="mt-3 max-w-prose">{text.etapes.map((x, i) => <li key={x} className="flex gap-4 border-t border-encre py-3.5"><span className="titre w-8 shrink-0 text-3xl text-[var(--laiton)]">{i + 1}</span><span className="pt-1 leading-snug">{x}</span></li>)}</ol>
          <dl className="grid max-w-prose gap-x-8 border-t border-encre sm:grid-cols-2"><div className="py-3.5"><dt className="titre text-lg text-kola-700">{p.win}</dt><dd className="mt-1 leading-snug">{text.gagne}</dd></div><div className="py-3.5"><dt className="titre text-lg text-[var(--prune)]">{p.lose}</dt><dd className="mt-1 leading-snug">{text.perd}</dd></div></dl>
          <p className="mt-2 max-w-prose text-sm">{sheet.seats.max === 1 ? p.seul : mets(p.joueurs, { a: sheet.seats.min, b: sheet.seats.max })}. {t.serment[1]}</p>
        </section>
        <Prepare mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} fields={sheet.tunable.filter((f) => f.key !== "niveau")} siege={!!pal?.siege} />
      </div>
    </main>
  );
}
