import Link from "next/link";
import { notFound } from "next/navigation";
import { cle, vignette } from "@p2/game/src/domaine/vignettes";
import { SoundSwitch } from "@/components/univers/domaine/ambiance";
import { Art, Marches, cover } from "@/components/univers/domaine/art";
import { HEURES } from "@/components/univers/domaine/heures";
import { Prepare } from "@/components/univers/domaine/prepare";
import { getD } from "@/i18n/domaine-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** La fiche d'un mode : ce qu'on joue, comment, avec qui et sur quoi. */
export default async function Mode({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, d: t } = await getD(), text = Object.hasOwn(t.modes, mode) ? t.modes[mode] : undefined;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "domaine", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const hour = HEURES.find((x) => x.modes.includes(mode)) ?? HEURES[0]!;
  return (
    <main>
      <div className={cn("pb-12", hour.dark && "d-sombre text-[#fff6ea]")} style={{ background: hour.fill }}>
        <div className="mx-auto max-w-5xl px-4 pt-3">
          <div className="flex items-center"><Link href="/univers/domaine" className="d-cle petit papier">{t.name}</Link><span className="ml-auto"><SoundSwitch dark={hour.dark} /></span></div>
          <div className="mt-7 grid items-center gap-x-10 gap-y-6 md:grid-cols-2">
            <Art svg={cover(vignette(mode))} className="aspect-4/3 overflow-hidden rounded-xl [&>svg]:!h-full" />
            <div><h1 className="text-[clamp(3rem,13vw,5.4rem)] !leading-[0.9]">{sheet.name}</h1><p className="mt-4 max-w-prose text-lg leading-snug">{text.brief}</p><a href="#fiche" className="d-cle mt-6 lg:!hidden">{t.prep.title}</a></div>
          </div>
        </div>
      </div>
      <div className="d-heure"><Marches fill="#fff6ea" />
        <div className="mx-auto grid max-w-5xl gap-x-12 gap-y-9 px-4 pt-8 pb-16 lg:grid-cols-[1fr_25rem] lg:items-start">
          <section>
            <h2 className="text-3xl">{t.prep.rules}</h2>
            <ol className="mt-4 max-w-prose space-y-5">{text.steps.map((x, i) => <li key={x} className="grid grid-cols-[2.6rem_1fr] gap-3"><span aria-hidden className="d-titre text-5xl !leading-[0.85] text-[#c8392d]">{i + 1}</span><span className="text-lg leading-snug">{x}</span></li>)}</ol>
            <div className="mt-8 grid max-w-prose gap-3 sm:grid-cols-2"><div className="rounded-lg bg-[#d9f0e6] px-4 py-3.5"><h3 className="text-xl text-kola-700">{t.prep.win}</h3><p className="mt-1 leading-snug">{text.win}</p></div><div className="rounded-lg bg-[#fdebe5] px-4 py-3.5"><h3 className="text-xl text-piment-700">{t.prep.lose}</h3><p className="mt-1 leading-snug">{text.lose}</p></div></div>
            <p className="mt-6 flex items-center gap-3 font-bold"><Art svg={cle(mode)} className="w-14 shrink-0" />{t.book.item[mode]}</p>
          </section>
          <Prepare mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} />
        </div>
      </div>
    </main>
  );
}
