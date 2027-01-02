import Link from "next/link";
import { MODES_3D } from "@p2/game/src/furtive-3d/types";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/furtif/ambiance";
import { Art, VIGNETTE } from "@/components/univers/furtif/art";
import { Prepare } from "@/components/univers/furtif/prepare";
import { VersionAvant } from "@/components/univers/volume/version";
import { getU } from "@/i18n/univers-server";
import { ouvertEn3D } from "@/lib/univers-3d";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** L'ordre de mission : ce qu'on joue, comment, avec qui et sur quoi. */
export default async function OrdreDeMission({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, u } = await getU(), t = u.f, text = t.modes[mode];
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "classe-furtive", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-5xl px-4 pt-3 pb-14">
      <div className="flex items-center"><Link href="/univers/classe-furtive" className="ticket encre petit">{t.name}</Link><span className="ml-auto"><SoundSwitch /></span></div>
      <div className="mt-5 grid gap-x-10 gap-y-7 lg:grid-cols-[1fr_25rem] lg:items-start">
        <section>
          <Art svg={VIGNETTE[mode]!.replace("<svg ", '<svg preserveAspectRatio="xMidYMid slice" ')} className="iris h-52 overflow-hidden sm:h-72 [&>svg]:h-full" style={{ clipPath: "polygon(0 1.5%, 40% 0, 100% 2%, 99.3% 98%, 55% 100%, 0.5% 98.5%)" }} />
          <h1 className="mt-5 text-5xl sm:text-7xl">{sheet.name}</h1>
          <p className="mt-3 max-w-prose text-lg leading-snug">{text.brief}</p>
          {ouvertEn3D("classe-furtive") && (MODES_3D as readonly string[]).includes(mode) ? <div className="mt-4"><VersionAvant /></div> : null}
          <a href="#ordre" className="ticket mt-4 lg:!hidden">{t.prep.title}</a>
          <h2 className="mt-7 text-3xl">{t.prep.rules}</h2>
          <ol className="mt-3 max-w-prose">{text.steps.map((x, i) => <li key={x} className="flex gap-4 border-t-2 border-encre py-3"><span className="affiche w-7 shrink-0 text-4xl text-[#a92412]">{i + 1}</span><span className="pt-0.5 leading-snug">{x}</span></li>)}</ol>
          <dl className="mt-1 grid max-w-prose border-t-2 border-encre sm:grid-cols-2 sm:gap-6"><div className="py-3"><dt className="affiche text-xl text-[#0a5748]">{t.prep.win}</dt><dd className="leading-snug">{text.win}</dd></div><div className="py-3"><dt className="affiche text-xl text-[#a92412]">{t.prep.lose}</dt><dd className="leading-snug">{text.lose}</dd></div></dl>
        </section>
        <Prepare mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} />
      </div>
    </main>
  );
}
