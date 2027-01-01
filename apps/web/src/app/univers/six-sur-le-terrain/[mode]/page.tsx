import Link from "next/link";
import { notFound } from "next/navigation";
import { TEINTES, afficheSix } from "@p2/game/src/six-sur-le-terrain/affiches";
import { Sons } from "@/components/univers/six-sur-le-terrain/ambiance";
import { Balle, Image } from "@/components/univers/six-sur-le-terrain/art";
import { rateDe } from "@/components/univers/six-sur-le-terrain/murs";
import { Preparer } from "@/components/univers/six-sur-le-terrain/preparer";
import { getSix } from "@/i18n/six-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { choicesFor, modeSheet } from "@/server/univers/catalog";
import { studentOf } from "@/server/univers/service";

/** La fiche d'un mode : l'affiche, les trois temps du jeu, ce que fait un raté, puis de quoi lancer un match. */
export default async function Fiche({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale, g } = await getSix(), p = g.prep, f = Object.hasOwn(g.modes, mode) ? g.modes[mode] : undefined;
  if (!f) notFound();
  const [fiche, matieres, eleve] = await Promise.all([modeSheet(s.user.id, "six-sur-le-terrain", mode, locale), choicesFor(s.user.id, locale), studentOf(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return (
    <main className="pb-14">
      <div className="flex items-center bg-[var(--encre)] px-4 text-white"><Link href="/univers/six-sur-le-terrain" className="lien-h">{g.nom}</Link><span className="ml-auto"><Sons clair /></span></div>
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid gap-x-12 gap-y-6 pt-7 md:grid-cols-[20rem_1fr] md:items-start">
          <div className="mur-h !block"><span className="collee mx-auto w-60 md:w-full"><Image svg={afficheSix(mode)} className="passage" /><span className="nom-h" aria-hidden style={{ color: TEINTES[mode as keyof typeof TEINTES]?.[1] }}>{fiche.name}</span></span></div>
          <section>
            <h1 className="titre text-[clamp(2.3rem,9vw,4.400rem)]">{fiche.name}</h1>
            <p className="mt-5 max-w-prose text-xl leading-snug">{f.brief}</p>
            <a href="#jouer" className="coup fort !mt-5">{p.titre}</a>
            <h2 className="mt-8 text-3xl">{p.regles}</h2>
            <ol className="mt-3 max-w-prose space-y-2.5">{f.steps.map((x, i) => <li key={x} className="flex items-stretch bg-white text-lg leading-snug"><span aria-hidden className="score grid w-14 shrink-0 -skew-x-6 place-items-center text-4xl text-white" style={{ background: ["var(--mer)", "var(--prune)", "var(--violet)"][i] }}>{i + 1}</span><span className="px-4 py-3">{x}</span></li>)}</ol>
            <p className="mt-4 flex max-w-prose items-start gap-3 border-l-[6px] border-[var(--jaune)] bg-[var(--citron)] px-4 py-3 leading-snug"><Balle className="mt-0.5 w-8 shrink-0" /><span>{p[rateDe(mode)]}</span></p>
            <dl className="mt-5 grid max-w-prose gap-5 sm:grid-cols-2"><div><dt className="bois text-xl text-[var(--vert)]">{p.gagne}</dt><dd className="leading-snug">{f.win}</dd></div><div><dt className="bois text-xl text-[var(--prune)]">{p.perdu}</dt><dd className="leading-snug">{f.lose}</dd></div></dl>
          </section>
        </div>
        <div className="mt-12 pr-2"><Preparer mode={mode} niveau={eleve.levelName} matieres={matieres} variantes={fiche.variants} /></div>
      </div>
    </main>
  );
}
