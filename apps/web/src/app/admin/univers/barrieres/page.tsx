import Link from "next/link";
import { ouvrirGrandeAction } from "@/app/actions/barrieres-gestion";
import { ActionForm } from "@/components/forms/action-form";
import { Card } from "@/components/ui/card";
import { Cases, Commun } from "@/components/univers/academie-des-sceaux/gestion/champs";
import { Liste } from "@/components/univers/academie-des-sceaux/gestion/liste";
import { requireUser } from "@/server/auth/session";
import { campagnesMenees, choixGrande } from "@/server/univers/barrieres/gestion";

export const metadata = { title: "La Loi des Barrières" };
export default async function Barrieres() {
  const s = await requireUser({ roles: ["ADMIN"] }), me = { id: s.user.id, roles: s.user.roles }, [list, choix] = await Promise.all([campagnesMenees(me), choixGrande(me)]), relire = list.reduce((n, c) => n + c.aRelire, 0);
  return (
    <div className="space-y-8">
      <div><Link href="/admin/univers" className="font-semibold text-ndop-700 underline">Univers de jeu</Link><h1 className="souligne mt-2 text-3xl font-extrabold">La Loi des Barrières</h1><p className="mt-2 max-w-prose text-encre-2">Les grandes campagnes de tout le site.{relire ? ` ${relire} loi${relire > 1 ? "s attendent" : " attend"} une relecture.` : ""}</p><p className="mt-3"><Link href="/admin/univers/barrieres/reglages" className="font-semibold text-ndop-700 underline">Régler les colonies, les points, les lois et les événements</Link></p></div>
      <section><h2 className="mb-3 text-xl font-bold">Campagnes</h2><Liste list={list} base="/admin/univers/barrieres" /></section>
      <Card><h2 className="mb-4 text-xl font-bold">Ouvrir une grande campagne</h2><ActionForm action={ouvrirGrandeAction} submit="Ouvrir la campagne" className="space-y-5">
        <fieldset className="space-y-2"><legend className="mb-1.5 text-sm font-semibold text-encre-2">Pour qui ?</legend><label className="flex min-h-11 items-center gap-2.5"><input type="radio" name="format" value="OUVERTE" defaultChecked className="size-5 accent-ndop-700" />Tous les élèves, ou ceux des niveaux cochés</label><label className="flex min-h-11 items-center gap-2.5"><input type="radio" name="format" value="ETABLISSEMENTS" className="size-5 accent-ndop-700" />Des établissements qui s'affrontent</label></fieldset>
        <Commun subjects={choix.subjects} jours={28} colonies={6} />
        <details className="rounded-xl border border-trait px-4 py-2"><summary className="min-h-9 cursor-pointer font-semibold">Niveaux <span className="font-normal text-encre-3">(aucun coché : tous)</span></summary><div className="py-3"><Cases name="niveau" list={choix.levels} /></div></details>
        {choix.schools.length ? <details className="rounded-xl border border-trait px-4 py-2"><summary className="min-h-9 cursor-pointer font-semibold">Établissements <span className="font-normal text-encre-3">(aucun coché : tous ; seulement pour le second choix)</span></summary><div className="py-3"><Cases name="ecole" list={choix.schools} /></div></details> : null}
      </ActionForm></Card>
    </div>
  );
}
