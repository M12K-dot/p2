import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/age-de-l-etincelle/ambiance";
import { Art, cover } from "@/components/univers/age-de-l-etincelle/art";
import { VilleDuNiveau } from "@/components/univers/age-de-l-etincelle/cite";
import { VIGNETTE } from "@/components/univers/age-de-l-etincelle/dessins";
import { Prepare } from "@/components/univers/age-de-l-etincelle/prepare";
import { getE } from "@/i18n/etincelle-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { villeDe } from "@/server/univers/monde";
import { studentOf } from "@/server/univers/service";

/** La fiche d'un chantier : ce qu'on joue, comment, avec qui et sur quoi. */
export default async function Chantier({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, e: t } = await getE(), text = t.modes[mode];
  if (!text) notFound();
  const [sheet, subjects, st, town] = await Promise.all([modeSheet(s.user.id, "age-de-l-etincelle", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id), villeDe(s.user.id, "age-de-l-etincelle", mode)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-5xl px-4 pt-3 pb-14">
      <div className="flex items-center"><Link href="/univers/age-de-l-etincelle" className="e-plaque pierre petit">{t.place}</Link><span className="ml-auto"><SoundSwitch /></span></div>
      <div className="mt-6 grid gap-x-10 gap-y-7 lg:grid-cols-[1fr_25rem] lg:items-start">
        <section>
          <span className="e-cadre e-taille h-56 sm:h-80"><Art svg={cover(VIGNETTE[mode] ?? "")} className="h-full [&>svg]:!h-full" /></span>
          <h1 className="mt-6 text-4xl sm:text-5xl">{sheet.name}</h1>
          <p className="mt-3 max-w-prose text-lg leading-snug">{text.brief}</p>
          <a href="#fiche" className="e-plaque mt-4 lg:!hidden">{t.prep.title}</a>
          {town && st.levelName ? <VilleDuNiveau {...town} level={st.levelName} t={t} /> : null}
          <h2 className="mt-8 text-2xl">{t.prep.rules}</h2>
          <ol className="mt-3 max-w-prose">{text.steps.map((x, i) => <li key={x} className="flex gap-4 border-t-[3px] border-encre py-3"><span className="e-titre grid size-9 shrink-0 place-items-center rounded-full border-[3px] border-encre bg-[#f3cf3c] text-lg">{i + 1}</span><span className="pt-0.5 leading-snug">{x}</span></li>)}</ol>
          <dl className="grid max-w-prose gap-x-6 border-t-[3px] border-encre sm:grid-cols-2"><div className="py-3"><dt className="e-titre text-lg text-kola-600">{t.prep.win}</dt><dd className="leading-snug">{text.win}</dd></div><div className="py-3"><dt className="e-titre text-lg text-piment-700">{t.prep.lose}</dt><dd className="leading-snug">{text.lose}</dd></div></dl>
        </section>
        <Prepare mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} />
      </div>
    </main>
  );
}
