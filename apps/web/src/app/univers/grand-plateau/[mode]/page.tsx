import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/grand-plateau/ambiance";
import { Art, Pierre, VUES, cover } from "@/components/univers/grand-plateau/art";
import { Preparer } from "@/components/univers/grand-plateau/preparer";
import { getP } from "@/i18n/plateau-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** Un plateau avant de jouer : sa règle en trois pierres, ce qui fait gagner, et avec qui. */
export default async function Mode({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, p } = await getP(), text = Object.hasOwn(p.modes, mode) ? p.modes[mode] : undefined;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "grand-plateau", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-6xl px-4 pb-14">
      <div className="flex items-center pt-3"><Link href="/univers/grand-plateau" className="lien">{p.name}</Link><span className="ml-auto"><SoundSwitch /></span></div>
      <div className="mt-3 grid gap-x-10 gap-y-8 lg:grid-cols-[1fr_26rem] lg:items-start">
        <section>
          <div className="dalle overflow-hidden"><Art svg={cover(VUES[mode] ?? "")} className="h-56 sm:h-80 [&>svg]:h-full" />
            <div className="px-5 py-5 sm:px-8 sm:py-6"><h1 className="grave text-[clamp(2.4rem,9vw,4.6rem)]">{sheet.name}</h1><p className="mt-3 max-w-prose text-xl leading-snug">{text.brief}</p><a href="#ouvrir" className="galet mt-5 lg:!hidden">{p.prep.title}</a></div></div>
          <h2 className="mt-8 text-2xl">{p.prep.rules}</h2>
          <ol className="mt-3 max-w-prose space-y-3.5">{text.steps.map((x, i) => <li key={x} className="flex items-start gap-3 text-lg leading-snug"><Pierre c={[2, 1, 3][i % 3]!} k={i} className="w-9 shrink-0" /><span className="pt-1">{x}</span></li>)}</ol>
          <dl className="mt-7 grid max-w-prose gap-4 sm:grid-cols-2"><div className="dalle px-4 py-3"><dt className="taille text-lg text-[var(--color-kola-600)]">{p.prep.win}</dt><dd className="leading-snug">{text.win}</dd></div><div className="dalle px-4 py-3"><dt className="taille text-lg text-[var(--color-laterite-600)]">{p.prep.lose}</dt><dd className="leading-snug">{text.lose}</dd></div></dl>
        </section>
        <Preparer mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} />
      </div>
    </main>
  );
}
