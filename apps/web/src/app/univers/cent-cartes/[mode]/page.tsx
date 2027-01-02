import Link from "next/link";
import { notFound } from "next/navigation";
import { fighterOf } from "@p2/pedagogy";
import { banniere } from "@p2/game/src/cent-cartes/vignettes";
import { Sons } from "@/components/univers/cent-cartes/ambiance";
import { Perlage, Titre } from "@/components/univers/cent-cartes/art";
import { Preparer } from "@/components/univers/cent-cartes/preparer";
import { ENSEMBLE } from "@/components/univers/cent-cartes/salles";
import { getC } from "@/i18n/cent-cartes-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** La fiche d'un mode : comment on gagne, ce que fait un raté, et de quoi ouvrir une partie. */
export default async function Fiche({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getC(), p = g.prep, f = Object.hasOwn(g.modes, mode) ? g.modes[mode] : undefined;
  if (!f) notFound();
  const [fiche, matieres, eleve] = await Promise.all([modeSheet(s.user.id, "cent-cartes", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="mx-auto max-w-6xl px-4 pb-14">
      <div className="flex items-center"><Link href="/univers/cent-cartes" className="lien-p">{g.nom}</Link><span className="ml-auto"><Sons /></span></div>
      <Perlage svg={banniere(mode, fighterOf(eleve.fighterSeed, locale).look)} plein className="h-44 rounded-md sm:h-80" />
      <div className="mt-7 grid gap-x-14 gap-y-8 lg:grid-cols-[1fr_27rem] lg:items-start">
        <section>
          <h1 className="text-[clamp(1.700rem,8vw,3.300rem)]"><Titre>{fiche.name}</Titre></h1>
          <p className="mt-4 max-w-prose text-xl leading-snug">{f.brief}</p>
          <a href="#ouvrir" className="perle corail mt-5 lg:!hidden">{p.titre}</a>
          <h2 className="mt-8 text-2xl">{p.regles}</h2>
          <ol className="mt-3 max-w-prose space-y-3">{f.steps.map((x, i) => <li key={x} className="flex gap-4 text-lg leading-snug"><span aria-hidden className="compte grid size-10 shrink-0 place-items-center rounded-full bg-[var(--cobalt)] text-xl text-white shadow-[0_0_0_3px_#fffaf0,0_0_0_5px_#1746d1]">{i + 1}</span><span className="pt-1">{x}</span></li>)}</ol>
          <p className="mt-6 max-w-prose rounded-md bg-[#fff3cf] px-4 py-3 leading-snug">{p.rate}{ENSEMBLE.has(mode) ? ` ${p.camp}` : ""}</p>
          <dl className="mt-5 grid max-w-prose gap-5 sm:grid-cols-2"><div><dt className="text-lg font-bold text-[var(--lagon)]">{p.gagne}</dt><dd className="leading-snug">{f.win}</dd></div><div><dt className="text-lg font-bold text-[var(--brique)]">{p.perdu}</dt><dd className="leading-snug">{f.lose}</dd></div></dl>
        </section>
        <Preparer mode={mode} niveau={eleve.levelName} matieres={matieres} variantes={fiche.variants} />
      </div>
    </main>
  );
}
