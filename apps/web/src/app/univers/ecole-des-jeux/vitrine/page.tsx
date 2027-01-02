import { notFound } from "next/navigation";
import { vitrineAction } from "@/app/actions/univers";
import { Insigne } from "@/components/univers/ecole-des-jeux/art";
import { pl } from "@/components/univers/ecole-des-jeux/narration";
import { mets } from "@/i18n/ecole";
import { getE } from "@/i18n/ecole-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { vitrine } from "@/server/univers/saisons";
import { Bureau } from "../cadre-page";

/** La vitrine : des insignes à prix fixe, payés en cauris de jeu. */
export default async function Vitrine({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { t } = await getE(), c = t.vitrine, { erreur } = await searchParams;
  const v = await vitrine(s.user.id, "ecole-des-jeux").catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  if (!v) notFound();
  const geste = (g: "prendre" | "porter", insigne: string, prix: number, texte: string, cls: string) => <form action={vitrineAction}><input type="hidden" name="univers" value="ecole-des-jeux" /><input type="hidden" name="geste" value={g} /><input type="hidden" name="insigne" value={insigne} /><input type="hidden" name="prix" value={prix} /><button className={`plaque petite ${cls}`}>{texte}</button></form>;
  return (
    <Bureau titre={c.title} intro={c.intro}>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2"><p className="text-lg font-bold">{t.hub.bourse}{t.colon}{pl(t, t.hub.cauris, v.balance)}</p>{v.worn ? geste("porter", "", 0, c.retirer, "pale") : null}</div>
      {erreur ? <p role="alert" className="feuillet mt-4 border-l-4 border-[var(--prune)] px-5 py-3 font-bold">{erreur.slice(0, 200)}</p> : null}
      <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{v.items.map((x) => <li key={x.code} className="feuillet flex flex-col items-center px-3 py-5 text-center"><Insigne code={x.code} className="w-24" /><b className="titre mt-3 text-lg">{t.insignes[x.code]}</b><span className="mt-1 mb-3 text-sm">{x.mine ? c.pris : pl(t, t.hub.cauris, x.prix)}</span><span className="mt-auto">{v.worn === x.code ? <b className="cachet vrai">{c.porte}</b> : x.mine ? geste("porter", x.code, 0, c.porter, "") : v.balance >= x.prix ? geste("prendre", x.code, x.prix, mets(c.prendre, { n: x.prix }), "prune") : <span className="text-sm">{mets(c.manque, { n: x.prix - v.balance })}</span>}</span></li>)}</ul>
    </Bureau>
  );
}
