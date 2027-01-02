import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/selection/ambiance";
import { Art, bannerArt } from "@/components/univers/selection/art";
import { Prepare } from "@/components/univers/selection/prepare";
import { getS } from "@/components/univers/selection/text-server";
import { VersionAvant } from "@/components/univers/volume/version";
import { ouvertEn3D } from "@/lib/univers-3d";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { fighterOf } from "@p2/pedagogy";
import { MODES_3D } from "@p2/game/src/selection-3d/types";
import { studentOf } from "@/server/univers/service";

/** La feuille de match : ce qu'on joue, comment, avec qui et sur quoi. */
export default async function FeuilleDeMatch({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getS(), text = Object.hasOwn(t.modes, mode) ? t.modes[mode] : undefined;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "selection", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="pb-16">
      <div className="relative border-b-4 border-craie-blanche bg-[var(--terre)] max-sm:pt-15">
        <Art svg={bannerArt(mode, fighterOf(st.fighterSeed, locale).look).replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')} className="allume h-64 overflow-hidden sm:h-96 [&>svg]:h-full" />
        <div className="absolute inset-x-0 top-0 mx-auto flex max-w-5xl items-center px-4 pt-3"><Link href="/univers/selection" className="depart nuit petit ml-1.5 [--fond:var(--terre)]">{t.name}</Link><span className="ml-auto rounded-full bg-[var(--nuit)]"><SoundSwitch /></span></div>
      </div>
      <div className="mx-auto mt-7 grid max-w-5xl gap-x-12 gap-y-8 px-4 lg:grid-cols-[1fr_25rem] lg:items-start">
        <section>
          <h1 className="text-[clamp(2.3rem,9vw,4.2rem)]">{sheet.name}</h1>
          <p className="mt-4 max-w-prose text-lg leading-snug">{text.brief}</p>
          {ouvertEn3D("selection") && (MODES_3D as readonly string[]).includes(mode) ? <div className="version-nuit mt-5"><VersionAvant /></div> : null}
          <a href="#feuille" className="depart mt-6 ml-1.5 lg:!hidden">{t.prep.title}</a>
          <h2 className="mt-9 text-2xl">{t.prep.rules}</h2>
          <ol className="mt-3 max-w-prose">{text.steps.map((x, i) => <li key={x} className="flex gap-4 border-t border-[var(--nuit3)] py-3.5"><span className="large w-7 shrink-0 text-3xl text-craie-jaune">{i + 1}</span><span className="pt-1 leading-snug">{x}</span></li>)}</ol>
          <p className="max-w-prose border-t border-[var(--nuit3)] py-3.5 leading-snug">{t.prep.miss} {t.prep.ally[mode] ?? ""}</p>
          <dl className="grid max-w-prose border-t border-[var(--nuit3)] sm:grid-cols-2 sm:gap-8"><div className="py-3.5"><dt className="large text-lg text-craie-jaune">{t.prep.win}</dt><dd className="mt-0.5 leading-snug">{text.win}</dd></div><div className="py-3.5"><dt className="large text-lg text-craie-rose">{t.prep.lose}</dt><dd className="mt-0.5 leading-snug">{text.lose}</dd></div></dl>
        </section>
        <Prepare mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} />
      </div>
    </main>
  );
}
