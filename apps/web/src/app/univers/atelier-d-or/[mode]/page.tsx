import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/atelier-d-or/ambiance";
import { Enseigne, Vue } from "@/components/univers/atelier-d-or/art";
import { Preparer } from "@/components/univers/atelier-d-or/preparer";
import { getA } from "@/i18n/atelier-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** La fiche d'un mode : ce qu'on y fabrique, en trois gestes, et avec qui. */
export default async function Mode({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getA(), text = Object.hasOwn(t.modes, mode) ? t.modes[mode] : undefined, p = t.prep;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "atelier-d-or", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-6xl px-4 pb-14">
      <div className="flex items-center pt-3"><Link href="/univers/atelier-d-or" className="lien">{t.name}</Link><span className="ml-auto"><SoundSwitch /></span></div>
      <div className="mt-3 grid gap-x-12 gap-y-7 lg:grid-cols-[1fr_26rem] lg:items-start">
        <section>
          <Vue mode={mode} className="deplie h-56 sm:h-80" />
          <h1 className="mt-6"><Enseigne wide={700} className="[&>svg]:max-h-44">{sheet.name}</Enseigne></h1>
          <p className="mt-4 max-w-prose text-xl leading-snug">{text.brief}</p>
          <a href="#ouvrir" className="petale mt-5 lg:!hidden">{p.title}</a>
          <h2 className="mt-8 text-2xl">{p.rules}</h2>
          <ol className="mt-3 max-w-prose space-y-3">{text.steps.map((x, i) => <li key={x} className="flex gap-3 text-lg leading-snug"><span className="numero !size-9 !text-xl">{i + 1}</span><span className="pt-1">{x}</span></li>)}</ol>
          <dl className="mt-6 grid max-w-prose gap-5 sm:grid-cols-2"><div><dt className="filigrane text-lg text-[var(--jade)]">{p.win}</dt><dd className="leading-snug">{text.win}</dd></div><div><dt className="filigrane text-lg text-[var(--vermillon)]">{p.lose}</dt><dd className="leading-snug">{text.lose}</dd></div></dl>
        </section>
        <Preparer mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} />
      </div>
    </main>
  );
}
