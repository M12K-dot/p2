import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { finSaisonAction, reglagesAction } from "@/app/actions/parties";
import { ActionForm } from "@/components/forms/action-form";
import { Badge, Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Insigne } from "@/components/univers/ecole-des-jeux/art";
import { ecoleFr } from "@/i18n/ecole-fr";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { Reglages, adminReglages } from "@/server/univers/saisons";

export const metadata = { title: "Saison et récompenses" };
const jour = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });
/** La valeur d'un champ date et heure, à l'heure de Douala. */
const champ = (d: Date | string) => new Date(new Date(d).getTime() + 3_600_000).toISOString().slice(0, 16);
const SAISON = [["jours", "Durée d'une saison, en jours", 7, 120], ["parJour", "Parties classées par jour", 1, 30], ["partie", "Points pour une partie jouée", 0, 50], ["victoire", "Points en plus pour une victoire", 0, 100], ["etoile", "Points par étoile", 0, 50], ["juste", "Points par bonne réponse", 0, 10], ["conseil", "Places au conseil, par niveau", 1, 20], ["minimum", "Parties pour avoir un titre", 1, 30]] as const;
const BOURSE = [["partie", "Cauris pour une partie jouée", 0, 50], ["victoire", "Cauris en plus pour une victoire", 0, 100], ["etoile", "Cauris par étoile", 0, 50], ["presidence", "Cauris de la présidence, en fin de saison", 0, 1000], ["conseil", "Cauris du conseil, en fin de saison", 0, 1000]] as const;
const case_ = "flex min-h-11 items-center gap-2 border border-trait px-3 has-checked:border-ndop-700 has-checked:bg-ndop-50";
const titre = "mb-3 border-t-2 border-encre pt-4 text-xl font-bold";

/** Ce que l'administration règle pour tout l'univers, sans toucher au code. */
export default async function ReglagesUnivers({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; await requireUser({ roles: ["ADMIN"] }); if (!z.uuid().safeParse(id).success) notFound();
  const u = await adminReglages(id).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }); if (!u.config && u.code !== "ecole-des-jeux") notFound();
  const c = u.config ?? Reglages.parse({}), now = u.saisons.find((s) => !s.closedAt), nombre = (pre: string, [k, label, min, max]: readonly [string, string, number, number], value: number) => <Field key={k} label={label} htmlFor={`${pre}${k}`} hint={`De ${min} à ${max}`}><Input id={`${pre}${k}`} name={`${pre}${k}`} type="number" min={min} max={max} step={1} defaultValue={value} required /></Field>;
  const lignes = [...c.evenements, null, null].slice(0, 12);
  return (
    <div className="space-y-8">
      <div><Link href="/admin/univers" className="font-semibold text-ndop-700 underline">Univers de jeu</Link><h1 className="souligne mt-2 text-3xl font-extrabold">{u.name}</h1><p className="mt-2 max-w-prose text-encre-2">Saison, bourse, vitrine, adversaires et événements. Les cauris sont des points de jeu : ils se gagnent en jouant et ne s'achètent pas. Les règles de chaque mode se changent sur sa propre page.</p></div>
      <section><h2 className="mb-2 text-xl font-bold">Saisons</h2>
        {u.saisons.length ? <ul className="border-t border-trait">{u.saisons.map((s) => <li key={s.id} className="flex flex-wrap items-baseline gap-x-5 gap-y-1 border-b border-trait py-2.5"><span className="min-w-56 flex-1"><b>{s.name}</b><span className="block text-sm text-encre-3">Du {jour.format(s.startsAt)} au {jour.format(s.endsAt)}</span></span><span className="text-sm">{s.players} élève{s.players > 1 ? "s" : ""}</span>{s.closedAt ? <span className="text-sm">{s.presidents.length ? `Présidence : ${s.presidents.map((p) => `${p.fighter} (${p.level})`).join(", ")}` : "Aucun titre"}</span> : <Badge tone="kola">En cours</Badge>}</li>)}</ul> : <p className="text-encre-2">La première saison commence à la première partie.</p>}
        {now ? <ActionForm inline action={finSaisonAction} hidden={{ id }} submit="Changer la fin" variant="contour" className="mt-4 flex flex-wrap items-end gap-3"><Field label="Fin de la saison en cours, heure de Douala" htmlFor="fin"><Input id="fin" name="fin" type="datetime-local" defaultValue={champ(now.endsAt)} required /></Field></ActionForm> : null}</section>
      <Card><ActionForm action={reglagesAction} hidden={{ id }} submit="Enregistrer les réglages" className="space-y-8">
        <section><h2 className="mb-3 text-xl font-bold">Points de saison</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{SAISON.map((f) => nombre("s.", f, c.saison[f[0]]))}</div>
          <h3 className="mt-5 mb-2 font-bold">Noms des saisons, à tour de rôle</h3><div className="grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3, 4, 5].flatMap((i) => (["fr", "en"] as const).map((l) => <Input key={`${l}${i}`} name={`n.${l}.${i}`} aria-label={`Saison ${i + 1}, ${l === "fr" ? "en français" : "en anglais"}`} placeholder={l === "fr" ? "En français" : "En anglais"} maxLength={60} defaultValue={c.saison.noms[i]?.[l] ?? ""} />))}</div></section>
        <section><h2 className={titre}>Bourse</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{BOURSE.map((f) => nombre("b.", f, c.bourse[f[0]]))}</div></section>
        <section><h2 className={titre}>Adversaires de l'arène</h2><p className="mb-3 text-sm text-encre-2">Les caractères tirés pour compléter les parties. Au moins trois.</p><div className="flex flex-wrap gap-2">{Object.entries(ecoleFr.temperaments).map(([k, l]) => <label key={k} className={case_}><input type="checkbox" name="t" value={k} defaultChecked={(c.adversaires as string[]).includes(k)} className="size-4 accent-ndop-700" />{l}</label>)}</div></section>
        <section><h2 className={titre}>Vitrine</h2><p className="mb-3 text-sm text-encre-2">Un insigne retiré reste à ceux qui l'ont pris.</p><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{(u.vitrine.length ? u.vitrine : []).map((x) => <li key={x.code} className="flex items-center gap-3 border border-trait p-3"><input type="hidden" name="v" value={x.code} /><Insigne code={x.code} className="w-12 shrink-0" /><div className="min-w-0 flex-1"><b>{ecoleFr.insignes[x.code]}</b><label className="mt-1 flex items-center gap-2 text-sm"><Input name={`v.prix.${x.code}`} aria-label={`Prix de ${ecoleFr.insignes[x.code]}`} type="number" min={1} max={5000} defaultValue={x.prix} required className="!h-10 !w-24" />cauris</label></div><label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name={`v.ouvert.${x.code}`} defaultChecked={x.ouvert} className="size-4 accent-ndop-700" />Offert</label></li>)}</ul></section>
        <section><h2 className={titre}>Événements</h2><p className="mb-3 text-sm text-encre-2">Un bonus de points et de cauris pendant quelques jours. Laissez le nom vide pour supprimer une ligne.</p>
          <div className="space-y-5">{lignes.map((e, i) => <fieldset key={i} className="border border-trait p-4"><legend className="px-1 font-bold">{e ? e.nom : "Nouvel événement"}</legend><input type="hidden" name="e" value={i} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Field label="Nom" htmlFor={`en${i}`}><Input id={`en${i}`} name={`e.nom.${i}`} maxLength={60} defaultValue={e?.nom} /></Field><Field label="Nom en anglais" htmlFor={`ee${i}`}><Input id={`ee${i}`} name={`e.en.${i}`} maxLength={60} defaultValue={e?.nomEn} /></Field><Field label="Bonus, en %" htmlFor={`eb${i}`}><Input id={`eb${i}`} name={`e.bonus.${i}`} type="number" min={0} max={100} defaultValue={e?.bonus ?? 50} /></Field><Field label="Début, heure de Douala" htmlFor={`ed${i}`}><Input id={`ed${i}`} name={`e.debut.${i}`} type="datetime-local" defaultValue={e ? champ(e.debut) : undefined} /></Field><Field label="Fin" htmlFor={`ef${i}`}><Input id={`ef${i}`} name={`e.fin.${i}`} type="datetime-local" defaultValue={e ? champ(e.fin) : undefined} /></Field></div>
            <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-ndop-700">Modes concernés{e?.modes.length ? ` (${e.modes.length})` : " (tous)"}</summary><div className="flex flex-wrap gap-2">{u.modes.map((m) => <label key={m.code} className={`${case_} text-sm`}><input type="checkbox" name={`e.modes.${i}`} value={m.code} defaultChecked={e?.modes.includes(m.code)} className="size-4 accent-ndop-700" />{m.name}</label>)}</div></details></fieldset>)}</div></section>
      </ActionForm></Card>
    </div>
  );
}
