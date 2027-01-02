import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundSwitch } from "@/components/univers/cites-libres/ambiance";
import { Art, VUES, cover } from "@/components/univers/cites-libres/art";
import { Preparer } from "@/components/univers/cites-libres/preparer";
import { getC } from "@/i18n/cites-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** Un mode avant de jouer : sa règle en trois pas, ce qui fait gagner, ce qu'il laisse au monde, et avec qui. */
export default async function Mode({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, p } = await getC(), text = Object.hasOwn(p.modes, mode) ? p.modes[mode] : undefined;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "cites-libres", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-6xl px-4 pb-14">
      <div className="flex items-center pt-3"><Link href="/univers/cites-libres" className="lien">{p.name}</Link><span className="ml-auto"><SoundSwitch /></span></div>
      <div className="mt-3 grid gap-x-12 gap-y-8 pr-2 lg:grid-cols-[1fr_26rem] lg:items-start">
        <section>
          <div className="bloc clair"><Art svg={cover(VUES[mode] ?? "")} className="h-56 overflow-hidden sm:h-80 [&>svg]:h-full" />
            <div className="px-5 py-5 sm:px-8 sm:py-6"><h1 className="decoupe encre text-[clamp(2.2rem,8vw,4.2rem)]">{sheet.name}</h1><p className="mt-4 max-w-prose text-xl leading-snug">{text.brief}</p><a href="#ouvrir" className="planche mt-5 lg:!hidden">{p.prep.title}</a></div></div>
          <h2 className="mt-9 text-2xl">{p.prep.rules}</h2>
          <ol className="mt-3 max-w-prose space-y-4">{text.steps.map((x, i) => <li key={x} className="flex items-start gap-4 text-lg leading-snug"><span className="bloc peche titre grid size-9 shrink-0 place-items-center text-xl">{i + 1}</span><span className="pt-1">{x}</span></li>)}</ol>
          <dl className="mt-8 grid max-w-prose gap-x-5 gap-y-5 sm:grid-cols-2"><div className="bloc jade px-4 py-3"><dt className="titre text-lg text-[var(--color-kola-700)]">{p.prep.win}</dt><dd className="leading-snug">{text.win}</dd></div><div className="bloc px-4 py-3"><dt className="titre text-lg text-[var(--color-laterite-700)]">{p.prep.lose}</dt><dd className="leading-snug">{text.lose}</dd></div><div className="bloc nuit px-4 py-3 sm:col-span-2"><dt className="titre text-lg text-[var(--or)]">{p.prep.monde}</dt><dd className="leading-snug">{text.monde}</dd></div></dl>
        </section>
        <Preparer mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} />
      </div>
    </main>
  );
}
