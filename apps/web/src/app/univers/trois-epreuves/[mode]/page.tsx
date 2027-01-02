import Link from "next/link";
import { notFound } from "next/navigation";
import { MODES_3D } from "@p2/game/src/epreuves-3d/types";
import { SoundSwitch } from "@/components/univers/trois-epreuves/ambiance";
import { Maitre, image } from "@/components/univers/trois-epreuves/art";
import { Prepare } from "@/components/univers/trois-epreuves/prepare";
import { VersionAvant } from "@/components/univers/volume/version";
import { getE } from "@/i18n/trois-epreuves-server";
import { ouvertEn3D } from "@/lib/univers-3d";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** L'invitation : ce qu'on joue, comment, avec qui et sur quoi. */
export default async function Etape({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getE(), text = Object.hasOwn(t.modes, mode) ? t.modes[mode] : undefined;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "trois-epreuves", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const act = Math.max(0, t.acts.findIndex((a) => a.modes.includes(mode)));
  return (
    <main className="pb-14">
      <div className="relative isolate h-64 overflow-hidden border-b-4 border-encre sm:h-[24rem]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image(mode)} alt="" fetchPriority="high" className="apparait absolute inset-0 -z-10 size-full object-cover sm:object-[50%_92%]" />
        <div className="mx-auto flex max-w-5xl items-center px-4 pt-3"><Link href="/univers/trois-epreuves" className="galet nuit petit">{t.name}</Link><span className="tablette ml-auto px-1"><SoundSwitch /></span></div>
      </div>
      <div className="mx-auto grid max-w-5xl gap-x-10 px-5 lg:grid-cols-[1fr_25rem] lg:items-start">
        <section>
          <h1 className="tablette relative -mt-9 w-fit px-5 pt-1.5 pb-3 text-5xl sm:-mt-11 sm:text-7xl">{sheet.name}</h1>
          <div className="mt-5 flex items-start gap-4"><Maitre i={act as 0 | 1 | 2} className="w-20 shrink-0 sm:w-28" /><div className="pt-1"><p className="max-w-prose text-lg leading-snug">{text.brief}</p><a href="#invitation" className="galet mt-3 lg:!hidden">{t.prep.title}</a></div></div>
          {ouvertEn3D("trois-epreuves") && (MODES_3D as readonly string[]).includes(mode) ? <div className="mt-5"><VersionAvant /></div> : null}
          <h2 className="mt-7 text-3xl">{t.prep.rules}</h2>
          <ol className="mt-2 max-w-prose">{text.steps.map((x, i) => <li key={x} className="flex gap-4 border-t-2 border-trait py-3"><span className="pinceau w-7 shrink-0 text-center text-4xl text-[#a93f14]">{i + 1}</span><span className="pt-1 leading-snug">{x}</span></li>)}</ol>
          <dl className="grid max-w-prose border-t-2 border-trait sm:grid-cols-2 sm:gap-6"><div className="py-3"><dt className="pinceau text-2xl text-[#1f4a45]">{t.prep.win}</dt><dd className="leading-snug">{text.win}</dd></div><div className="py-3"><dt className="pinceau text-2xl text-[#a93f14]">{t.prep.lose}</dt><dd className="leading-snug">{text.lose}</dd></div></dl>
        </section>
        <div className="mt-6 px-1.5"><Prepare mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} /></div>
      </div>
    </main>
  );
}
