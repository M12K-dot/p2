import Link from "next/link";
import { notFound } from "next/navigation";
import { cites as C } from "@p2/pedagogy/client";
import { Blason, Figure, Signe } from "@/components/univers/cites-libres/art";
import { BIEN, BIENS_C, Batailles, CarteDuMonde, Cite, Cites, Commun, Dates, Journal, jourDe, nomDe } from "@/components/univers/cites-libres/monde";
import { getC } from "@/i18n/cites-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { aUneClasse, vueMonde } from "@/server/univers/cites/monde";
import { troquerMonde, verserMonde, voterMonde } from "../actions";
import { Entete } from "../entete";

/** La page du monde : sa carte, ce qu'on y décide cette semaine, sa halle, ses dates et son histoire. */
export default async function Monde({ searchParams }: { searchParams: Promise<{ portee?: string; erreur?: string; fait?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, p } = await getC(), q = await searchParams, portee = q.portee === "classe" ? "classe" as const : "niveau" as const, t = p.monde;
  const [m, classe] = await Promise.all([vueMonde(s.user.id, portee), aUneClasse(s.user.id)]).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }); if (!m) notFound();
  const moi = m.moi, cite = moi ? m.guildes[moi.cite]! : null, cache = <input type="hidden" name="portee" value={portee} />;
  const dit = (k: C.SujetVote, n: number) => (k === "loi" ? p.mots.lois[n]! : k === "figure" ? p.mots.figures[n]! : k === "evenement" ? p.mots.evenements[n]! : k === "petition" ? t.signer : k === "defi" ? t.defi(n + 1, nomDe(m, p, m.iles[n]!.a)) : n >= C.ROMPRE ? t.rompre(nomDe(m, p, n - C.ROMPRE)) : t.traiteAvec(p.mots.genres[n % 3]!, nomDe(m, p, Math.floor(n / 3))));
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <Entete p={p} page="monde" portee={portee} classe={classe} erreur={q.erreur} fait={q.fait} />
      <h1 className="decoupe encre mt-4 text-[clamp(2.4rem,9vw,4.6rem)]">{portee === "classe" ? t.classe(m.nom) : t.niveau(m.nom)}</h1>
      <p className="mt-4 max-w-prose text-lg leading-snug">{m.pause ? t.pause : t.semaine(m.semaine, jourDe(m.fin, locale))} {t.seul}</p>
      <section className="mt-7 pr-2" aria-label={t.carte}><CarteDuMonde m={m} p={p} mine={moi?.cite ?? null} touche={moi?.touche ?? []} /></section>

      {moi && cite ? <>
        <section aria-labelledby="mienne" className="mt-11"><div className="flex items-center gap-4"><Blason e={cite.ens} className="w-16" /><div><h2 id="mienne" className="text-2xl sm:text-3xl">{p.mots.guilde(cite.ens)}</h2><p>{t.eclat(cite.eclat)}, {t.membres(cite.membres, m.places)}</p></div></div><div className="bloc clair mt-5 mr-2 px-5 py-5"><Cite m={m} p={p} g={moi.cite} /></div><p className="mt-4 text-sm">{t.apports(moi.faits, moi.max)}</p></section>

        <section aria-labelledby="decider" className="mt-11"><h2 id="decider" className="scroll-mt-4 text-2xl sm:text-3xl">{t.decider}</h2><p>{t.secret}</p>
          <ul className="mt-5 grid gap-x-6 gap-y-6 pr-2 lg:grid-cols-2">{C.SUJETS.filter((k) => moi.options[k].length).map((k) => { const mien = moi.bulletins[k], list = moi.options[k]; return <li key={k} className="bloc clair px-5 py-4"><h3 className="text-xl">{t.sujets[k]}</h3><p className="text-sm leading-snug">{t.sujetsAide[k]}</p>{mien === undefined ? null : <p className="mt-1.5 font-bold text-[var(--jade)]">{t.choisi(dit(k, mien))}</p>}
            <form action={voterMonde} className="mt-3">{cache}<input type="hidden" name="sujet" value={k} />
              {k === "petition" ? <button name="choix" value={1} disabled={mien !== undefined} className="planche petite">{t.signer}</button> : list.length > 4 ? <div className="flex flex-wrap items-end gap-3"><label className="min-w-0 flex-1"><span className="sr-only">{t.sujets[k]}</span><select name="choix" defaultValue={mien ?? list[0]} className="carte">{list.map((n) => <option key={n} value={n}>{dit(k, n)}</option>)}</select></label><button className="planche petite">{mien === undefined ? t.voter : t.change}</button></div>
                : <div className="grid gap-2.5">{list.map((n) => <button key={n} name="choix" value={n} aria-pressed={mien === n} className="carte w-full">{k === "figure" ? <Figure n={n} className="w-10 shrink-0" /> : null}<span>{dit(k, n)}{k === "evenement" ? <small>{t.evenements[n]}</small> : null}{k === "loi" ? <small>{C.LOIS[n]!.flatMap((x, j) => (x ? [`${p.mots.jauges[j]} ${x > 0 ? `+${x}` : x}`] : [])).join(", ")}</small> : null}</span></button>)}</div>}</form></li>; })}</ul></section>

        <section aria-labelledby="halle" className="mt-11"><h2 id="halle" className="scroll-mt-4 text-2xl sm:text-3xl">{t.halle}</h2><p className="max-w-prose leading-snug">{t.halleAide}</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-5 pr-2 sm:grid-cols-4">{BIEN.map((b, i) => <li key={b} className="bloc peche px-3 py-3 text-center"><Signe n={b} c={BIENS_C[i]!} className="mx-auto w-11" /><p className="titre text-lg">{p.mots.biens[i]}</p><p className="text-sm">{t.coffre}{p.colon}<b>{moi.biens[i]}</b></p><p className="text-sm">{t.reserve}{p.colon}<b>{m.marche[i]}</b></p></li>)}</ul>
          <div className="mt-7 grid gap-x-10 gap-y-7 lg:grid-cols-2">
            <form action={troquerMonde} className="flex flex-wrap items-end gap-3">{cache}{(["donne", "prend"] as const).map((k, j) => <label key={k} className="min-w-32 flex-1 text-sm font-bold">{t[k]}<select name={k} defaultValue={j} className="carte mt-1 text-base">{p.mots.biens.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label>)}<button className="planche petite">{t.troquer}</button>
              <details className="w-full text-sm"><summary className="lien cursor-pointer">{p.mots.prix[0]!.toUpperCase() + p.mots.prix.slice(1)}</summary><ul className="grid grid-cols-2 gap-x-6 gap-y-0.5">{m.taux.flatMap((row, a) => row.flatMap((n, b) => (a === b ? [] : [<li key={`${a}${b}`}>{p.mots.biens[a]} → {p.mots.biens[b]}{p.colon}{t.taux(n)}</li>])))}</ul></details></form>
            <form action={verserMonde} className="flex flex-wrap items-end gap-3">{cache}<label className="min-w-28 flex-1 text-sm font-bold">{t.quoi}<select name="bien" className="carte mt-1 text-base">{p.mots.biens.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label><label className="w-20 text-sm font-bold">{t.combien}<input name="combien" type="number" min={1} max={99} defaultValue={1} inputMode="numeric" className="carte mt-1 text-base" /></label><label className="min-w-40 flex-1 text-sm font-bold">{t.ou}<select name="bat" className="carte mt-1 text-base">{p.mots.batiments.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label><button className="planche petite">{t.donner}</button><p className="w-full text-sm">{t.verserAide}</p></form>
          </div></section>
      </> : <section className="bloc nuit mt-9 mr-2 px-5 py-5"><p className="titre text-2xl">{p.hub.sansGuilde}</p><Link href={`/univers/cites-libres/guilde${portee === "classe" ? "?portee=classe" : ""}`} className="planche or mt-4">{p.guilde.choisir}</Link></section>}

      <div className="mt-12 grid gap-x-12 gap-y-11 lg:grid-cols-2"><Commun m={m} p={p} /><Dates m={m} p={p} locale={locale} /></div>
      <div className="mt-11"><Cites m={m} p={p} mine={moi?.cite ?? null} lien={(g) => `/univers/cites-libres/guilde?${portee === "classe" ? "portee=classe&" : ""}cite=${g}`} /></div>
      <div className="mt-11 grid gap-x-12 gap-y-11 lg:grid-cols-2"><Batailles m={m} p={p} /><Journal m={m} p={p} /></div>
    </main>
  );
}
