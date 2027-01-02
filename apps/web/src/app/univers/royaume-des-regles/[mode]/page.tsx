import Link from "next/link";
import { notFound } from "next/navigation";
import { MODES_3D } from "@p2/game/src/royaume-3d/types";
import { SoundSwitch } from "@/components/univers/royaume-des-regles/ambiance";
import { Art, VIEW, cover } from "@/components/univers/royaume-des-regles/art";
import { Preparer } from "@/components/univers/royaume-des-regles/preparer";
import { VersionAvant } from "@/components/univers/volume/version";
import { getR } from "@/i18n/royaume-server";
import { ouvertEn3D } from "@/lib/univers-3d";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

const JETONS = new Set(["le-pari-intellectuel", "le-marche-des-regles"]);
/** La règle d'une case : ce qu'on y fait, comment, et avec qui. */
export default async function Regle({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, r } = await getR(), text = Object.hasOwn(r.modes, mode) ? r.modes[mode] : undefined;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "royaume-des-regles", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-6xl px-4 pb-14">
      <div className="flex items-center pt-3"><Link href="/univers/royaume-des-regles" className="r-lien">{r.name}</Link><span className="ml-auto"><SoundSwitch /></span></div>
      <div className="mt-3 grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_26rem] lg:items-start">
        <section>
          <Art svg={cover(VIEW[mode] ?? "")} className="r-vue r-ouvre h-56 sm:h-80 [&>svg]:h-full" />
          <h1 className="mt-5 text-[clamp(2.3rem,8.5vw,4.4rem)]"><span className="r-enseigne">{sheet.name}</span></h1>
          <p className="mt-2 max-w-prose text-xl leading-snug font-medium">{text.brief}</p>
          <a href="#preparer" className="r-bois r-touche rose mt-5 lg:!hidden">{r.prep.title}</a>
          {ouvertEn3D("royaume-des-regles") && (MODES_3D as readonly string[]).includes(mode) ? <div className="mt-5"><VersionAvant /></div> : null}
          <h2 className="mt-8 text-2xl">{r.prep.rules}</h2>
          <ol className="mt-3 max-w-prose space-y-3">{text.steps.map((x, i) => <li key={x} className="flex items-start gap-4 text-lg leading-snug"><span aria-hidden className="r-bois r-titre mt-0.5 grid size-10 shrink-0 place-items-center text-xl" style={{ "--c": "0.4rem", "--ep": "0.28rem", "--face": ["var(--citron)", "var(--menthe)", "#ffc9de"][i % 3], "--cote": ["var(--ambre)", "#3fb8a4", "#e0689a"][i % 3] } as React.CSSProperties}>{i + 1}</span><span className="pt-1.5">{x}</span></li>)}</ol>
          <dl className="mt-7 grid max-w-prose gap-5 sm:grid-cols-2"><div><dt className="r-titre text-lg text-[var(--lagon)]">{r.prep.win}</dt><dd className="leading-snug">{text.win}</dd></div><div><dt className="r-titre text-lg text-[#8a1743]">{r.prep.lose}</dt><dd className="leading-snug">{text.lose}</dd></div></dl>
        </section>
        <Preparer mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} teams={sheet.teams === 2} jetons={JETONS.has(mode)} />
      </div>
    </main>
  );
}
