import Link from "next/link";
import { ouvrirClasseAction } from "@/app/actions/barrieres-gestion";
import { ActionForm } from "@/components/forms/action-form";
import { Card } from "@/components/ui/card";
import { Cases, Commun } from "@/components/univers/academie-des-sceaux/gestion/champs";
import { Liste } from "@/components/univers/academie-des-sceaux/gestion/liste";
import { requireUser } from "@/server/auth/session";
import { campagnesMenees } from "@/server/univers/barrieres/gestion";
import { classBaskets } from "@/server/univers/teacher";

export const metadata = { title: "Grandes campagnes" };
export default async function Campagnes() {
  const s = await requireUser({ roles: ["TEACHER"] }), me = { id: s.user.id, roles: s.user.roles }, [classes, list] = await Promise.all([classBaskets(me), campagnesMenees(me)]), ready = classes.filter((c) => c.subjects.length), subjects = [...new Map(ready.flatMap((c) => c.subjects.map((x) => [x.code, x]))).values()];
  return (
    <div className="space-y-8">
      <div><Link href="/enseignant/parties" className="font-semibold text-ndop-700 underline">Parties de classe</Link><h1 className="souligne mt-2 text-3xl font-extrabold">La Loi des Barrières, grandes campagnes</h1><p className="mt-2 max-w-prose text-encre-2">Une campagne dure plusieurs jours. Chaque élève y joue à son heure, quelques minutes à la fois, sur le programme de sa classe. Une absence ne fait perdre aucun point, il n'y a pas de messagerie, et vous relisez les lois qui changent la façon de gagner.</p></div>
      <Card><h2 className="mb-4 text-xl font-bold">Ouvrir une campagne</h2>{ready.length ? <ActionForm action={ouvrirClasseAction} submit="Ouvrir la campagne" className="space-y-5"><fieldset><legend className="mb-1.5 text-sm font-semibold text-encre-2">Pour quelles classes ? <span className="font-normal text-encre-3">(plusieurs : elles s'affrontent)</span></legend><Cases name="classe" list={ready.map((c) => ({ id: c.id, name: `${c.name}, ${c.level}` }))} on={ready.slice(0, 1).map((c) => c.id)} /></fieldset><Commun subjects={subjects} /><label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" name="code" value="oui" className="size-5 accent-ndop-700" />Donner un code, pour que la classe d'un collègue puisse entrer</label></ActionForm> : <p className="text-encre-2">Il vous faut d'abord une classe dont le niveau a des exercices. <Link href="/enseignant" className="font-semibold text-ndop-700 underline">Mes classes</Link></p>}</Card>
      <section><h2 className="mb-3 text-xl font-bold">Vos campagnes</h2><Liste list={list} base="/enseignant/parties/barrieres" /></section>
    </div>
  );
}
