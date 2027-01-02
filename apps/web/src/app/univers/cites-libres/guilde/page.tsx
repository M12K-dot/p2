import { notFound } from "next/navigation";
import { Blason, Joueur, Signe } from "@/components/univers/cites-libres/art";
import { Composer } from "@/components/univers/cites-libres/enseigne";
import { Cite, METIER } from "@/components/univers/cites-libres/monde";
import { getC } from "@/i18n/cites-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { aUneClasse, compagnons, vueMonde } from "@/server/univers/cites/monde";
import { enseigneGuilde, fonderGuilde, metierGuilde, rejoindreGuilde } from "../actions";
import { Entete } from "../entete";

/** La guilde : en choisir une, en fonder une, tenir la sienne. Une guilde d'une autre cité se visite sans rien y changer. */
export default async function Guilde({ searchParams }: { searchParams: Promise<{ portee?: string; cite?: string; fonder?: string; erreur?: string; fait?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, p } = await getC(), q = await searchParams, portee = q.portee === "classe" ? "classe" as const : "niveau" as const, g = p.guilde, t = p.monde;
  const [m, classe] = await Promise.all([vueMonde(s.user.id, portee), aUneClasse(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }); if (!m) notFound();
  const num = (x: string | undefined) => (x && /^[0-5]$/.test(x) ? Number(x) : null), moi = m.moi, at = num(q.cite) ?? moi?.cite ?? null, c = at === null ? null : m.guildes[at]!, chezMoi = at !== null && moi?.cite === at, fonde = num(q.fonder), neuve = fonde !== null && !m.guildes[fonde]!.fondee ? fonde : null;
  const gens = at === null ? [] : await compagnons(s.user.id, portee, at, new Date(), locale), lien = (x: string) => `/univers/cites-libres/guilde?${portee === "classe" ? "portee=classe&" : ""}${x}`, bouge = !moi || moi.demenage, cache = <input type="hidden" name="portee" value={portee} />;
  const dite = (k: number) => { const x = m.guildes[k]!; return { ens: x.ens, spec: x.spec, devise: x.devise, appel: x.appel }; };
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16">
      <Entete p={p} page="guilde" portee={portee} classe={classe} erreur={q.erreur} fait={q.fait} />
      {neuve !== null ? <section><h1 className="decoupe encre mt-4 text-[clamp(2.3rem,8vw,4rem)]">{g.fonderTitre}</h1><p className="mt-4 max-w-prose">{g.fonderAide}</p><div className="bloc clair mt-6 mr-2 px-5 py-5"><Composer action={fonderGuilde} cite={neuve} portee={portee} depart={dite(neuve)} bouton={g.valider} /></div></section> : <>
        {c ? <section>
          <div className="mt-4 flex items-center gap-5"><Blason e={c.ens} className="w-24 sm:w-32" /><div className="min-w-0"><h1 className="decoupe encre text-[clamp(1.9rem,7vw,3.8rem)]">{p.mots.guilde(c.ens)}</h1><p className="mt-3 text-lg font-bold">{g.devises[c.devise]}</p><p className="text-sm leading-snug">{g.spec}{p.colon}{p.mots.specs[c.spec]}. {c.appel === null ? "" : `${g.cherche(p.mots.metiers[c.appel]!)}.`}</p></div></div>
          <div className="bloc clair mt-7 mr-2 px-5 py-5"><Cite m={m} p={p} g={at!} /></div>
          <h2 className="mt-10 text-2xl sm:text-3xl">{g.membres}</h2>
          {gens.length ? <ul className="mt-4 grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-5 lg:grid-cols-6">{gens.map((x, i) => <li key={i} className="text-center"><Joueur look={x.look} metier={x.metier} className="mx-auto w-20" /><p className="leading-tight font-bold">{x.moi ? p.lobby.you : x.court}</p><p className="text-sm leading-tight">{p.mots.metiers[x.metier]}{x.chef ? `, ${g.chef}` : ""}</p></li>)}</ul> : <p className="mt-2">{g.aucun}</p>}
        </section> : null}
        {chezMoi && moi ? <>
          <section aria-labelledby="metier" className="mt-10"><h2 id="metier" className="scroll-mt-4 text-2xl sm:text-3xl">{g.metier}</h2><p className="max-w-prose leading-snug">{g.metierAide}</p><form action={metierGuilde} className="mt-4 grid grid-cols-2 gap-3 pr-1 sm:grid-cols-3">{cache}{p.mots.metiers.map((x, i) => <button key={x} name="metier" value={i} aria-pressed={moi.metier === i} className="carte"><Signe n={METIER[i]!} className="w-8" /><span>{x}<small>{g.savoir(moi.savoirs[i] ?? 0)}</small></span></button>)}</form></section>
          {moi.chef ? <section className="mt-10"><h2 className="text-2xl sm:text-3xl">{g.enseigne}</h2><p>{g.enseigneAide}</p><details className="mt-2"><summary className="lien cursor-pointer">{g.enseigne}</summary><div className="bloc clair mt-3 mr-2 px-5 py-5"><Composer action={enseigneGuilde} portee={portee} depart={dite(at!)} bouton={g.garder} /></div></details></section> : null}
        </> : null}
        <section aria-labelledby="choisir" className="mt-11">{c ? <h2 id="choisir" className="text-2xl sm:text-3xl">{g.choisir}</h2> : <h1 id="choisir" className="decoupe encre mt-4 text-[clamp(2.3rem,8vw,4rem)]">{g.choisir}</h1>}<p className="mt-3 max-w-prose leading-snug">{g.choisirAide} {moi ? (bouge ? g.quitte : g.demain) : ""}</p>
          <ul className="mt-6 grid gap-x-5 gap-y-5 pr-2 sm:grid-cols-2">{m.guildes.map((x, k) => (k === moi?.cite ? null : <li key={k} className="bloc clair flex gap-4 px-4 py-4"><Blason e={x.ens} className="w-16 self-start" /><div className="min-w-0 flex-1"><p className="titre text-lg">{p.mots.guilde(x.ens)}</p><p className="text-sm leading-snug">{g.devises[x.devise]}. {p.mots.specs[x.spec]}.</p><p className="text-sm leading-snug first-letter:uppercase">{t.membres(x.membres, m.places)}{x.appel === null ? "" : `. ${g.cherche(p.mots.metiers[x.appel]!)}`}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">{x.membres >= m.places ? <b>{g.pleine}</b> : bouge ? <form action={rejoindreGuilde}>{cache}<input type="hidden" name="cite" value={k} /><button className="planche petite">{g.rejoindre}</button></form> : null}{!x.fondee && bouge ? <a href={lien(`fonder=${k}`)} className="lien">{g.fonder}</a> : null}</div></div></li>))}</ul></section>
        {chezMoi && c && !c.fondee ? <p className="mt-6"><a href={lien(`fonder=${at}`)} className="planche or">{g.fonder}</a></p> : null}
      </>}
    </main>
  );
}
