import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { saveRulesAction, toggleAction, versionAction } from "@/app/actions/parties";
import { ActionForm } from "@/components/forms/action-form";
import { Badge, Card, Stat } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { regleDe } from "@/components/univers/ecole-des-jeux/narration";
import { ecoleFr } from "@/i18n/ecole-fr";
import { ruleLabel } from "@/lib/regles-univers";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { adminMode } from "@/server/univers/catalog";

export const metadata = { title: "Règles d'un mode" };
const when = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });
export default async function AdminMode({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; await requireUser({ roles: ["ADMIN"] }); if (!z.uuid().safeParse(id).success) notFound();
  const m = await adminMode(id).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }), open = m.status === "PUBLISHED", played = Object.values(m.month).reduce((a, b) => a + b, 0), nom = (k: string) => (m.universe.code === "ecole-des-jeux" ? regleDe(ecoleFr, m.code, k) : ruleLabel(m.universe.code, k, m.code));
  return (
    <div className="space-y-7">
      <div><Link href="/admin/univers" className="font-semibold text-ndop-700 underline">Univers de jeu</Link><h1 className="souligne mt-2 text-3xl font-extrabold">{m.name}</h1><p className="mt-2 flex flex-wrap items-center gap-2 text-encre-2">{m.universe.name}{m.nameEn ? `, « ${m.nameEn} » en anglais` : ""} <Badge tone={open ? "kola" : "gris"}>{open ? "Ouvert" : m.built ? "Fermé" : "En construction"}</Badge></p><p className="mt-2 max-w-prose">{m.rule}</p></div>
      {m.universe.code === "cites-libres" ? <Link href="/admin/univers/cites-libres" className="font-semibold text-ndop-700 underline">Le monde qui dure : réglages et mondes ouverts</Link> : null}
      <div className="grid gap-4 sm:grid-cols-3"><Stat label="Parties, 30 derniers jours" value={played} /><Stat label="Finies" value={m.month.FINISHED ?? 0} /><Stat label="Règles en service" value={`Version ${m.version}`} /></div>
      {m.built ? <><ActionForm inline action={toggleAction} hidden={{ id: m.id, what: "mode", open: open ? "non" : "oui" }} submit={open ? "Fermer ce mode" : "Ouvrir ce mode"} variant={open ? "contour" : "primaire"} />
        <Card><h2 className="text-xl font-bold">Règles</h2><p className="mb-4 text-sm text-encre-2">Enregistrer crée une nouvelle version. Les parties en cours gardent la leur, et vous pouvez revenir à une ancienne.</p>
          <ActionForm action={saveRulesAction} hidden={{ id: m.id }} submit="Enregistrer une nouvelle version">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" key={m.version}>
              {m.fields.map((f) => <Field key={f.key} label={nom(f.key)} htmlFor={`r-${f.key}`} hint={f.min !== null || f.max !== null ? `De ${(f.min ?? 0).toLocaleString("fr")} à ${f.max?.toLocaleString("fr") ?? "…"}` : undefined}><Input id={`r-${f.key}`} name={`r.${f.key}`} type="number" step={f.whole ? 1 : "any"} min={f.min ?? undefined} max={f.max ?? undefined} defaultValue={f.value} required /></Field>)}
              {([["base", "XP pour avoir joué", 200], ["win", "XP en plus pour une victoire", 300], ["star", "XP par étoile", 100]] as const).map(([k, l, max]) => <Field key={k} label={l} htmlFor={`x-${k}`} hint={`De 0 à ${max}`}><Input id={`x-${k}`} name={`x.${k}`} type="number" min={0} max={max} step={1} defaultValue={m.rewards[k]} required /></Field>)}
            </div>
            <Field label="Pourquoi ce changement (facultatif)" htmlFor="note"><Input id="note" name="note" maxLength={200} /></Field>
          </ActionForm></Card>
        <section><h2 className="mb-2 text-xl font-bold">Versions</h2><ul className="border-t border-trait">{m.versions.map((v) => <li key={v.version} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-trait py-2"><span className="min-w-56 flex-1"><b>Version {v.version}</b>{v.note ? `, ${v.note}` : ""}<span className="block text-sm text-encre-3">{when.format(v.at)}{v.by ? `, ${v.by}` : ""}</span></span>{v.version === m.version ? <Badge tone="kola">En service</Badge> : <ActionForm inline action={versionAction} hidden={{ id: m.id, version: String(v.version) }} submit="Remettre en service" variant="contour" />}</li>)}</ul></section></> : null}
    </div>
  );
}
