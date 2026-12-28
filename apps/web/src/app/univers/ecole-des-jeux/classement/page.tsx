import { notFound } from "next/navigation";
import { Insigne, Visage } from "@/components/univers/ecole-des-jeux/art";
import { pl } from "@/components/univers/ecole-des-jeux/narration";
import { mets } from "@/i18n/ecole";
import { getE } from "@/i18n/ecole-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { palmares } from "@/server/univers/saisons";
import { Bureau } from "../cadre-page";

/** Le classement de la saison, dans le niveau de l'élève. */
export default async function Classement() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getE(), c = t.palmares;
  const p = await palmares(s.user.id, "ecole-des-jeux", new Date(), locale, 30).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  if (!p) notFound();
  const rows = p.mine && !p.table.some((x) => x.me) ? [...p.table, p.mine] : p.table;
  return (
    <Bureau titre={c.title} intro={`${mets(c.intro, { a: p.level })} ${pl(t, mets(t.hub.saison, { a: p.saison.name, n: "{n}" }), p.saison.days)}.`}>
      {rows.length ? <div className="feuillet mt-6 overflow-x-auto px-3 py-2 sm:px-5"><table className="tableau"><thead><tr><th scope="col">{c.place}</th><th scope="col">{c.joueur}</th><th scope="col" className="n">{c.points}</th><th scope="col" className="n max-sm:hidden">{c.victoires}</th><th scope="col" className="n max-sm:hidden">{c.parties}</th></tr></thead>
        <tbody>{rows.map((x) => <tr key={x.rank} className={x.me ? "moi" : undefined}><td className="titre">{x.rank}</td><td><span className="flex items-center gap-2.5"><Visage look={x.look} className="w-9 shrink-0" /><span className="min-w-0 leading-tight"><b>{x.name}</b>{x.me ? ` (${c.moi})` : ""}{x.title ? <span className="block text-sm font-bold text-[var(--prune)]">{c[x.title]}</span> : null}</span>{x.insigne ? <Insigne code={x.insigne} className="w-8 shrink-0" /> : null}</span></td><td className="n font-bold">{x.points}</td><td className="n max-sm:hidden">{x.won}</td><td className="n max-sm:hidden">{x.played}</td></tr>)}</tbody></table></div> : <p className="feuillet mt-6 px-5 py-4 font-bold">{c.vide}</p>}
      <p className="mt-6 max-w-prose leading-snug">{mets(c.comment, { n: p.jour.max })} {mets(c.seuil, { n: p.minimum })}</p>
      {p.past.length ? <><h2 className="mt-9 text-2xl">{c.passe}</h2><ul className="mt-2 border-t-2 border-encre">{p.past.map((x) => <li key={x.number} className="flex flex-wrap justify-between gap-x-6 border-b border-trait py-2.5"><b>{x.name}</b><span>{x.rank === 1 ? c.rang1 : mets(c.rang, { n: x.rank })}{x.title ? `, ${c[x.title].toLowerCase()}` : ""}, {x.points} {t.end.points}</span></li>)}</ul></> : null}
    </Bureau>
  );
}
