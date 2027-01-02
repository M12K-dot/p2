import Link from "next/link";
import { notFound } from "next/navigation";
import { MODES_3D } from "@p2/game/src/academie-3d/types";
import { Son } from "@/components/univers/academie-des-sceaux/ambiance";
import { Art, LUMIERE, Portail, roue } from "@/components/univers/academie-des-sceaux/art";
import { Prepare } from "@/components/univers/academie-des-sceaux/prepare";
import { VersionAvant } from "@/components/univers/volume/version";
import { getA } from "@/i18n/univers-academie-server";
import { ouvertEn3D } from "@/lib/univers-3d";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** Modes où il faut connaître la roue avant d'entrer. */
const ROUE = new Set(["exorcisme", "tournoi-des-ecoles"]);
/** Derrière le portail : ce qu'on joue, comment, avec qui et sur quoi. */
export default async function Seuil({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, a: t } = await getA(), text = Object.hasOwn(t.modes, mode) ? t.modes[mode] : undefined;
  if (!text) notFound();
  const [sheet, subjects, st] = await Promise.all([modeSheet(s.user.id, "academie-des-sceaux", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-6xl px-4 pt-3 pb-16 sm:px-6">
      <header className="flex items-center"><Link href="/univers/academie-des-sceaux" className="galet creux petit">{t.name}</Link><Son className="ml-auto" /></header>
      <div className="mt-6 grid gap-x-12 gap-y-9 lg:grid-cols-[1fr_26rem] lg:items-start">
        <section>
          <div className="items-center gap-x-8 sm:flex">
            <span className="portail mx-auto block w-[min(17rem,72vw)] shrink-0 sm:mx-0 sm:w-64"><Portail mode={mode} stars={0} /></span>
            <div className="max-sm:mt-5"><h1 className="text-[clamp(2.3rem,8.5vw,4rem)]">{sheet.name}</h1><p className="mt-4 max-w-prose text-lg leading-snug">{text.brief}</p>{ouvertEn3D("academie-des-sceaux") && (MODES_3D as readonly string[]).includes(mode) ? <div className="mt-4"><VersionAvant /></div> : null}<a href="#soiree" className="galet mt-5 lg:!hidden">{t.prep.title}</a></div>
          </div>
          {mode === "la-loi-des-barrieres" ? <Link href="/univers/academie-des-sceaux/barrieres" className="voile group mt-9 block px-6 py-5"><span className="ample block text-2xl">{t.loi.campagne.titre}</span><span className="doux mt-1.5 block max-w-prose leading-snug">{t.loi.campagne.accroche}</span><span className="galet aube petit mt-4">{t.loi.campagne.liste.vers}</span></Link> : null}
          <h2 className="mt-10 text-2xl">{t.prep.rules}</h2>
          <ol className="mt-5 max-w-prose">{text.steps.map((x, i) => <li key={x} className="relative flex gap-5 pb-6 last:pb-2"><span className="z-10 grid size-10 shrink-0 place-items-center rounded-full bg-[var(--nuit)] font-semibold" style={{ boxShadow: `inset 0 0 0 2px ${LUMIERE[i % 5]}`, color: LUMIERE[i % 5] }}>{i + 1}</span>{i < text.steps.length - 1 ? <i aria-hidden className="absolute top-10 bottom-0 left-5 w-px bg-[var(--brume)] opacity-40" /> : null}<span className="pt-2 leading-snug">{x}</span></li>)}</ol>
          <dl className="mt-3 grid max-w-prose gap-4 sm:grid-cols-2"><div className="border-l-2 border-[var(--citron)] pl-4"><dt className="text-[var(--citron)]">{t.prep.win}</dt><dd className="mt-0.5 leading-snug">{text.win}</dd></div><div className="border-l-2 border-[var(--corail)] pl-4"><dt className="text-[var(--corail)]">{t.prep.lose}</dt><dd className="mt-0.5 leading-snug">{text.lose}</dd></div></dl>
          {ROUE.has(mode) ? <div className="mt-10 items-center gap-8 sm:flex"><Art svg={roue} className="mx-auto w-64 shrink-0 sm:mx-0" /><div className="max-sm:mt-4"><h2 className="text-2xl">{t.wheel.title}</h2><p className="doux mt-2">{t.wheel.x}</p><ul className="mt-3 space-y-1.5">{t.wheel.beats.map((x, k) => <li key={x} className="flex items-center gap-3"><i aria-hidden className="size-2.5 rounded-full" style={{ background: LUMIERE[k] }} />{x}</li>)}</ul></div></div> : null}
        </section>
        <Prepare mode={mode} level={st.levelName} subjects={subjects} variants={sheet.variants} solo={sheet.seats.max === 1} />
      </div>
    </main>
  );
}
