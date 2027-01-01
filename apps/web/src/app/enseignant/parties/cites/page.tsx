import "@/components/univers/cites-libres/cites.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Blason } from "@/components/univers/cites-libres/art";
import { Batailles, CarteDuMonde, Cites, Commun, Dates, Journal, jourDe } from "@/components/univers/cites-libres/monde";
import { AmbianceProvider } from "@/components/univers/cites-libres/ambiance";
import { citesFr as p } from "@/i18n/cites";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { LearningError } from "@/server/learning/service";
import { classesEnseignant, mondeEnseignant } from "@/server/univers/cites/gestion";

export const metadata = { title: p.prof.title };
/** Le monde d'une classe, vu par son enseignant : la carte, ce qui vient, qui habite où. Jamais un bulletin. */
export default async function MondeDeClasse({ searchParams }: { searchParams: Promise<{ classe?: string }> }) {
  const s = await requireUser({ roles: ["TEACHER"] }), me = { id: s.user.id, roles: s.user.roles }, { classe } = await searchParams, t = p.prof;
  const absent = (e: unknown) => { if (e instanceof LearningError || e instanceof ForbiddenError) notFound(); throw e; }, classes = await classesEnseignant(me).catch(absent); if (classe !== undefined && !z.uuid().safeParse(classe).success) notFound();
  const id = classe ?? classes[0]?.id, w = id ? await mondeEnseignant(me, id).catch(absent) : null;
  return (
    <AmbianceProvider><div className="cites !min-h-0 px-4 pt-5 pb-12 sm:px-7">
      <Link href="/enseignant/parties" className="lien">Parties de classe</Link>
      <h1 className="decoupe encre mt-3 text-[clamp(2.2rem,7vw,4rem)]">{t.title}</h1><p className="mt-4 max-w-prose leading-snug">{t.intro}</p>
      {classes.length > 1 ? <nav aria-label={t.classes} className="mt-5 flex flex-wrap gap-2.5">{classes.map((c) => <Link key={c.id} href={`/enseignant/parties/cites?classe=${c.id}`} aria-current={c.id === id ? "page" : undefined} className={cn("carte", c.id === id && "!bg-[#ffd988]")}>{c.name}</Link>)}</nav> : null}
      {!w ? <p className="mt-6 font-bold">{t.aucune}</p> : <>
        <h2 className="mt-8 text-3xl">{w.classe.name}</h2><p>{w.vue.pause ? p.monde.pause : p.monde.semaine(w.vue.semaine, jourDe(w.vue.fin, "fr"))}</p>
        <div className="mt-5 pr-2"><CarteDuMonde m={w.vue} p={p} /></div>
        <section className="mt-10"><h2 className="text-2xl sm:text-3xl">{t.eleves}</h2><p className="max-w-prose text-sm leading-snug">{t.repartir} {t.bulletins}</p>
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[30rem] text-left"><thead className="text-sm"><tr>{[t.eleves, t.cite, t.metier, ""].map((x, i) => <th key={i} scope="col" className="border-b-2 border-[var(--encre)] py-2 pr-4">{x || <span className="sr-only">Parties</span>}</th>)}</tr></thead>
            <tbody>{w.eleves.map((e) => <tr key={e.id} className="border-b border-[var(--color-trait)]"><th scope="row" className="py-2 pr-4 font-bold">{e.nom}</th><td className="py-2 pr-4">{e.cite === null ? t.sans : <span className="flex items-center gap-2"><Blason e={w.vue.guildes[e.cite]!.ens} className="w-6" />{p.mots.guilde(w.vue.guildes[e.cite]!.ens)}{e.chef ? `, ${p.guilde.chef}` : ""}</span>}</td><td className="py-2 pr-4">{e.cite === null ? "" : p.mots.metiers[e.metier]}</td><td className="py-2 whitespace-nowrap">{t.parties(e.parties)}</td></tr>)}</tbody></table></div></section>
        <div className="mt-11 grid gap-x-12 gap-y-11 lg:grid-cols-2"><Commun m={w.vue} p={p} /><Dates m={w.vue} p={p} locale="fr" /></div>
        <div className="mt-11"><Cites m={w.vue} p={p} /></div>
        <div className="mt-11 grid gap-x-12 gap-y-11 lg:grid-cols-2"><Batailles m={w.vue} p={p} /><Journal m={w.vue} p={p} /></div></>}
    </div></AmbianceProvider>
  );
}
