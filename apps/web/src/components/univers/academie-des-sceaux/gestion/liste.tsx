import Link from "next/link";
import { Badge } from "@/components/ui/card";
import { campagneFr as c } from "@/i18n/univers-barrieres-campagne";
import type { campagnesMenees } from "@/server/univers/barrieres/gestion";
import { ETAT } from "./bilan";

const jour = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeZone: "Africa/Douala" });
export const Liste = ({ list, base }: { list: Awaited<ReturnType<typeof campagnesMenees>>; base: string }) => list.length ? <ul className="border-t border-trait">{list.map((m) => <li key={m.id} className="border-b border-trait"><Link href={`${base}/${m.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-ndop-50"><span className="min-w-48 flex-1"><b>{m.name}</b><span className="block text-sm text-encre-3">{c.formats[m.format]}, depuis le {jour.format(m.debut)}, jour {Math.min(m.jour, m.jours)} sur {m.jours}</span></span>{m.aRelire ? <Badge tone="laterite">{m.aRelire} loi{m.aRelire > 1 ? "s" : ""} à relire</Badge> : null}<span className="text-sm">{m.joueurs} élève{m.joueurs > 1 ? "s" : ""}</span><Badge tone={ETAT[m.status][1]}>{ETAT[m.status][0]}</Badge></Link></li>)}</ul> : <p className="text-encre-2">Aucune campagne pour l'instant.</p>;
