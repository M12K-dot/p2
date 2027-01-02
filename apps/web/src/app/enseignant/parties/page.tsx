import Link from "next/link";
import { PartyForm } from "@/components/univers/equipe/party-form";
import { Badge, Card } from "@/components/ui/card";
import { requireUser } from "@/server/auth/session";
import { classBaskets, openModes, teacherMatches } from "@/server/univers/teacher";

export const metadata = { title: "Parties de classe" };
const STATUS = { LOBBY: ["Ouverte", "soleil"], PLAYING: ["En cours", "ndop"], FINISHED: ["Finie", "kola"], CANCELLED: ["Arrêtée", "gris"] } as const;
const when = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });

export default async function Parties() {
  const s = await requireUser({ roles: ["TEACHER"] }), me = { id: s.user.id, roles: s.user.roles };
  const [classes, modes, list] = await Promise.all([classBaskets(me), openModes(), teacherMatches(me)]), ready = classes.filter((c) => c.subjects.length);
  return (
    <div className="space-y-8">
      <div><h1 className="souligne text-3xl font-extrabold">Parties de classe</h1><p className="mt-2 max-w-prose text-encre-2">Ouvrez une partie dans un univers de jeu, sur les matières et les chapitres de votre choix. Vos élèves la trouvent en entrant dans l'univers, et vous voyez ensuite ce que chacun a su faire.</p><p className="mt-3 max-w-prose"><Link href="/enseignant/parties/barrieres" className="font-semibold text-ndop-700 underline">Ouvrir une grande campagne</Link> <span className="text-encre-2">de La Loi des Barrières : plusieurs jours, une classe ou plusieurs l'une contre l'autre.</span></p>{modes.some((m) => m.universe === "cites-libres") ? <p className="mt-2"><Link href="/enseignant/parties/cites" className="inline-flex min-h-11 items-center font-semibold text-ndop-700 underline">Le monde de votre classe, dans Les Cités Libres</Link></p> : null}</div>
      <Card><h2 className="mb-4 text-xl font-bold">Préparer une partie</h2>
        {!modes.length ? <p className="text-encre-2">Aucun univers de jeu n'est ouvert pour le moment.</p> : !ready.length ? <p className="text-encre-2">Il vous faut d'abord une classe dont le niveau a des exercices. <Link href="/enseignant" className="font-semibold text-ndop-700 underline">Mes classes</Link></p> : <PartyForm classes={ready} modes={modes} />}</Card>
      <section><h2 className="mb-3 text-xl font-bold">Dernières parties</h2>
        {list.length ? <ul className="border-t border-trait">{list.map((m) => <li key={m.id} className="border-b border-trait"><Link href={`/enseignant/parties/${m.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-ndop-50"><span className="min-w-48 flex-1"><b>{m.name}</b><span className="block text-sm text-encre-3">{m.className}{m.rival ? ` contre ${m.rival}` : ""}, {when.format(m.at)}</span></span><span className="text-sm">{m.players} élève{m.players > 1 ? "s" : ""}</span><Badge tone={STATUS[m.status][1]}>{STATUS[m.status][0]}</Badge></Link></li>)}</ul> : <p className="text-encre-2">Aucune partie pour l'instant.</p>}</section>
    </div>
  );
}
