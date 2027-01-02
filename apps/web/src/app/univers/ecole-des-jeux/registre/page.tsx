import Link from "next/link";
import { notFound } from "next/navigation";
import { Etoile } from "@/components/univers/ecole-des-jeux/art";
import { pl } from "@/components/univers/ecole-des-jeux/narration";
import { mets } from "@/i18n/ecole";
import { getE } from "@/i18n/ecole-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { registre } from "@/server/univers/saisons";
import { Bureau } from "../cadre-page";

/** L'histoire de l'élève : ses parties, et chaque mouvement de sa bourse. */
export default async function Registre() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t } = await getE(), c = t.registre;
  const r = await registre(s.user.id, "ecole-des-jeux", locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const when = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-CM", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" });
  return (
    <Bureau titre={c.title}>
      <h2 className="mt-7 text-2xl">{c.parties}</h2>
      {r.parties.length ? <ul className="mt-2 border-t-2 border-encre">{r.parties.map((x) => <li key={x.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-trait py-2.5"><span className="min-w-48 flex-1 leading-tight"><b>{x.name}</b><span className="block text-sm">{when.format(new Date(x.at))}{x.classee ? "" : `, ${c.hors}`}</span></span><span className="flex"><span className="sr-only">{pl(t, t.hub.etoiles, x.stars)}</span>{[1, 2, 3].map((k) => <Etoile key={k} on={x.stars >= k} className="w-4" />)}</span><span className={x.won ? "font-bold text-kola-700" : ""}>{x.won ? c.gagnee : c.finie}{x.rank ? `, ${mets(c.place, { a: x.rank, b: x.players })}` : ""}</span>{x.cauris ? <b className="tabular-nums">+{pl(t, t.hub.cauris, x.cauris)}</b> : null}<Link href={`/univers/partie/${x.id}`} className="lien">{c.revoir}</Link></li>)}</ul> : <p className="mt-2">{c.videParties}</p>}
      <h2 className="mt-10 text-2xl">{c.mouvements}</h2>
      {r.mouvements.length ? <ul className="mt-2 border-t-2 border-encre">{r.mouvements.map((x) => <li key={x.id} className="flex flex-wrap items-baseline gap-x-5 border-b border-trait py-2"><span className="min-w-48 flex-1">{x.kind === "titre" ? c.titre : x.kind === "vitrine" ? mets(c.vitrine, { c: t.colon, a: t.insignes[x.label] ?? "" }) : x.label}<span className="block text-sm">{when.format(new Date(x.at))}</span></span><b className="tabular-nums">{x.amount > 0 ? "+" : "−"}{Math.abs(x.amount)}</b><span className="w-24 text-right text-sm tabular-nums">{mets(c.solde, { n: x.balance })}</span></li>)}</ul> : <p className="mt-2">{c.videMouvements}</p>}
    </Bureau>
  );
}
