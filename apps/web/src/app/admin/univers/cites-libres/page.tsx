import Link from "next/link";
import { ActionForm } from "@/components/forms/action-form";
import { Card, Stat } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { ruleLabel } from "@/lib/regles-univers";
import { requireUser } from "@/server/auth/session";
import { adminMondes } from "@/server/univers/cites/gestion";
import { reglerMondesAction } from "./actions";

export const metadata = { title: "Le monde des Cités Libres" };
export default async function AdminMondes() {
  await requireUser({ roles: ["ADMIN"] }); const a = await adminMondes(), s = (n: number) => (n > 1 ? "s" : "");
  return (
    <div className="space-y-7">
      <div><Link href="/admin/univers" className="font-semibold text-ndop-700 underline">Univers de jeu</Link><h1 className="souligne mt-2 text-3xl font-extrabold">Le monde des Cités Libres</h1><p className="mt-3 max-w-prose text-encre-2">Chaque niveau et chaque classe a sa carte. Elle avance une semaine après l'autre, même quand peu d'élèves jouent : des guerriers tiennent les cités vides. Rien de ce qu'un élève a gagné ne se perd quand vous changez un réglage.</p></div>
      <div className="grid gap-4 sm:grid-cols-3"><Stat label="Mondes ouverts" value={a.total} /><Stat label="Élèves installés" value={a.mondes.reduce((n, w) => n + w.habitants, 0)} /><Stat label="Le temps" value={a.pause ? "En pause" : "Avance"} /></div>
      <Card><h2 className="mb-4 text-xl font-bold">Réglages</h2>
        <ActionForm action={reglerMondesAction} submit="Enregistrer les réglages">
          <label className="flex items-start gap-3"><input type="checkbox" name="pause" defaultChecked={a.pause} className="mt-1 size-5" /><span><b>Mettre les mondes en vacances</b><span className="block text-sm text-encre-2">Aucune semaine ne se ferme et aucune date n'avance, jusqu'à ce que vous enleviez la pause. Les élèves peuvent toujours jouer.</span></span></label>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{a.champs.map((f) => <Field key={f.key} label={ruleLabel("cites-libres.monde", f.key)} htmlFor={`m-${f.key}`} hint={`De ${f.min} à ${f.max}`}><Input id={`m-${f.key}`} name={`r.${f.key}`} type="number" step={1} min={f.min} max={f.max} defaultValue={f.value} required /></Field>)}</div>
        </ActionForm></Card>
      <section><h2 className="mb-2 text-xl font-bold">Mondes</h2>{a.mondes.length ? <ul className="border-t border-trait">{a.mondes.map((w) => <li key={w.id} className="flex flex-wrap items-baseline gap-x-5 gap-y-1 border-b border-trait py-2.5"><span className="min-w-56 flex-1"><b>{w.nom}</b><span className="block text-sm text-encre-3">{w.classe ? "Monde d'une classe" : `Monde de niveau, numéro ${w.numero}`}, semaine {w.semaine}</span></span><span className="text-sm">{w.habitants} élève{s(w.habitants)}, {w.guildes} guilde{s(w.guildes)} fondée{s(w.guildes)}, {w.parties} partie{s(w.parties)}</span></li>)}</ul> : <p className="text-encre-2">Aucun monde pour l'instant. Le premier s'ouvre quand un élève entre dans l'univers.</p>}</section>
    </div>
  );
}
