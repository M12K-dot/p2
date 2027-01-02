import Link from "next/link";
import { toggleAction } from "@/app/actions/parties";
import { ActionForm } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/card";
import { requireUser } from "@/server/auth/session";
import { adminUniverses } from "@/server/univers/catalog";

export const metadata = { title: "Univers de jeu" };
export default async function AdminUnivers() {
  await requireUser({ roles: ["ADMIN"] });
  const list = await adminUniverses(), modes = list.flatMap((u) => u.modes);
  return (
    <div className="space-y-6">
      <div><h1 className="souligne text-3xl font-extrabold">Univers de jeu</h1><p className="mt-2 max-w-prose text-encre-2">{list.length} univers, {modes.length} modes, dont {modes.filter((m) => m.built).length} construits et {modes.filter((m) => m.status === "PUBLISHED").length} ouverts. Un mode en construction n'est pas visible des élèves et ne peut pas s'ouvrir.</p></div>
      {list.map((u) => (
        <details key={u.id} open={u.built > 0} className="border-t-2 border-encre pt-3">
          <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-3"><span className="font-display text-xl font-bold">{u.name}</span><Badge tone={u.status === "PUBLISHED" ? "kola" : "gris"}>{u.status === "PUBLISHED" ? "Ouvert" : "Fermé"}</Badge><span className="text-sm text-encre-3">{u.built} construit{u.built > 1 ? "s" : ""} sur {u.modes.length}</span></summary>
          {u.built ? <div className="my-3"><ActionForm inline action={toggleAction} hidden={{ id: u.id, what: "univers", open: u.status === "PUBLISHED" ? "non" : "oui" }} submit={u.status === "PUBLISHED" ? "Fermer cet univers" : "Ouvrir cet univers aux élèves"} variant={u.status === "PUBLISHED" ? "contour" : "primaire"} /></div> : null}
          {u.code === "ecole-des-jeux" ? <p className="mb-3"><Link href={`/admin/univers/reglages/${u.id}`} className="font-semibold text-ndop-700 underline">Saison, bourse, vitrine, adversaires et événements</Link></p> : null}
          {u.code === "cites-libres" && u.built ? <p className="mb-3"><Link href="/admin/univers/cites-libres" className="font-semibold text-ndop-700 underline">Le monde qui dure : réglages et mondes ouverts</Link></p> : null}
          <ul>{u.modes.map((m) => <li key={m.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-trait py-2.5"><span className="min-w-64 flex-1">{m.built ? <Link href={`/admin/univers/${m.id}`} className="font-bold text-ndop-700 underline">{m.name}</Link> : <b>{m.name}</b>}<span className="block text-sm text-encre-2">{m.rule}</span>{m.code === "la-loi-des-barrieres" ? <Link href="/admin/univers/barrieres" className="text-sm font-semibold text-ndop-700 underline">Grandes campagnes et réglages</Link> : null}</span><Badge tone={m.status === "PUBLISHED" ? "kola" : m.built ? "soleil" : "gris"}>{m.status === "PUBLISHED" ? "Ouvert" : m.built ? "Prêt, fermé" : "En construction"}</Badge>{m.matches ? <span className="text-sm tabular-nums">{m.matches} partie{m.matches > 1 ? "s" : ""}</span> : null}</li>)}</ul>
        </details>
      ))}
    </div>
  );
}
