import Link from "next/link";
import { notFound } from "next/navigation";
import { fighterOf } from "@p2/pedagogy";
import { MODES_3D } from "@p2/game/src/comptoir-3d/types";
import { banniere } from "@p2/game/src/grand-comptoir/vignettes";
import { Sons } from "@/components/univers/grand-comptoir/ambiance";
import { Gravure, Titre } from "@/components/univers/grand-comptoir/art";
import { Preparer } from "@/components/univers/grand-comptoir/preparer";
import { rateDe } from "@/components/univers/grand-comptoir/salles";
import { VersionAvant } from "@/components/univers/volume/version";
import { getG } from "@/i18n/comptoir-server";
import { ouvertEn3D } from "@/lib/univers-3d";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** La fiche d'une affaire : comment on gagne, ce que coûte un raté, et de quoi ouvrir une partie. */
export default async function Fiche({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getG(), p = g.prep, f = Object.hasOwn(g.modes, mode) ? g.modes[mode] : undefined;
  if (!f) notFound();
  const [fiche, matieres, eleve] = await Promise.all([modeSheet(s.user.id, "grand-comptoir", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const rate = rateDe(mode);
  return (
    <main className="mx-auto max-w-6xl px-4 pb-14">
      <div className="flex items-center"><Link href="/univers/grand-comptoir" className="lien-c">{g.nom}</Link><span className="ml-auto"><Sons /></span></div>
      <div className="feuillet p-2.5"><Gravure svg={banniere(mode, fighterOf(eleve.fighterSeed, locale).look)} plein className="imprime h-44 sm:h-80" /></div>
      <div className="mt-6 grid gap-x-14 gap-y-8 lg:grid-cols-[1fr_27rem] lg:items-start">
        <section>
          <h1 className="text-[clamp(1.9rem,7.500vw,3.7rem)]"><Titre>{fiche.name}</Titre></h1>
          <p className="mt-4 max-w-prose text-xl leading-snug">{f.brief}</p>
          {ouvertEn3D("grand-comptoir") && (MODES_3D as readonly string[]).includes(mode) ? <div className="mt-4"><VersionAvant /></div> : null}
          <a href="#ouvrir" className="tampon rouge !mt-5 lg:!hidden">{p.titre}</a>
          <h2 className="mt-8 text-2xl">{p.regles}</h2>
          <ol className="filets mt-2 max-w-prose">{f.steps.map((x, i) => <li key={x} className="flex gap-4 border-b border-[var(--color-trait)] py-3 text-lg leading-snug"><span aria-hidden className="chiffre w-6 shrink-0 text-center text-3xl leading-none text-[var(--vermillon)]">{i + 1}</span><span>{x}</span></li>)}</ol>
          <p className="mt-4 max-w-prose border-l-4 border-[var(--or)] bg-[#fdefc4] px-4 py-2.5 leading-snug">{p[rate]}{mode === "la-crise-economique" ? ` ${p.camp}` : ""}</p>
          <dl className="mt-5 grid max-w-prose gap-5 sm:grid-cols-2"><div><dt className="romain text-lg text-[var(--vert)]">{p.gagne}</dt><dd className="leading-snug">{f.win}</dd></div><div><dt className="romain text-lg text-[var(--vermillon)]">{p.perdu}</dt><dd className="leading-snug">{f.lose}</dd></div></dl>
        </section>
        <Preparer mode={mode} niveau={eleve.levelName} matieres={matieres} variantes={fiche.variants} solo={fiche.seats.max === 1} />
      </div>
    </main>
  );
}
