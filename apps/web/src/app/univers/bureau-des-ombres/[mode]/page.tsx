import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/bureau-des-ombres/ambiance";
import { Art, VIEW, cover } from "@/components/univers/bureau-des-ombres/art";
import { Preparer } from "@/components/univers/bureau-des-ombres/preparer";
import { getB } from "@/i18n/bureau-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** Le dossier d'une affaire : ce qu'on cherche, comment, et avec qui. */
export default async function Affaire({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, b } = await getB(), text = Object.hasOwn(b.modes, mode) ? b.modes[mode] : undefined;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "bureau-des-ombres", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-6xl px-4 pb-14">
      <div className="flex items-center pt-3"><Link href="/univers/bureau-des-ombres" className="lien">{b.name}</Link><span className="ml-auto"><SoundSwitch /></span></div>
      <div className="mt-3 grid gap-x-12 gap-y-7 lg:grid-cols-[1fr_26rem] lg:items-start">
        <section>
          <Art svg={cover(VIEW[mode] ?? "")} className="ouvre h-56 overflow-hidden sm:h-80 [&>svg]:h-full" />
          <h1 className="mt-5 text-[clamp(2.4rem,9vw,4.8rem)]"><span className="store">{sheet.name}</span></h1>
          <p className="deposition mt-3 max-w-prose text-xl leading-snug">{text.brief}</p>
          <a href="#ouvrir" className="faisceau mt-5 lg:!hidden">{b.prep.title}</a>
          <h2 className="mt-8 text-2xl">{b.prep.rules}</h2>
          <ol className="mt-3 max-w-prose space-y-3 border-l-[3px] border-[var(--rouge)]">{text.steps.map((x) => <li key={x} className="relative pl-6 text-lg leading-snug"><i aria-hidden className="absolute top-[0.35em] -left-[0.6rem] block size-4 rounded-full bg-[var(--rouge)]" />{x}</li>)}</ol>
          <dl className="mt-6 grid max-w-prose gap-5 sm:grid-cols-2"><div><dt className="plaque text-lg text-[var(--lampe)]">{b.prep.win}</dt><dd className="leading-snug">{text.win}</dd></div><div><dt className="plaque text-lg text-[#ff8a92]">{b.prep.lose}</dt><dd className="leading-snug">{text.lose}</dd></div></dl>
        </section>
        <Preparer mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} />
      </div>
    </main>
  );
}
