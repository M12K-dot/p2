import type { accountAccess } from "@/server/billing/grants";
import { changeAccessEndAction, giveAccessAction, revokeAccessAction } from "@/app/actions/billing";
import { ActionForm } from "@/components/forms/action-form";
import { day } from "@/components/billing/labels";
import { Badge, Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";

/** AAAA-MM-JJ à Douala, le format d'un champ date. */
const iso = (d: Date) => new Date(d.getTime() + 3600_000).toISOString().slice(0, 10);

/** Fiche d'un compte : ses abonnements en cours, et de quoi en offrir, en prolonger ou en retirer un. */
export function AccountAccess({ userId, access, now = new Date() }: { userId: string; access: Awaited<ReturnType<typeof accountAccess>>; now?: Date }) {
  const { targets, grants, paid, plans } = access;
  const min = iso(now), inOneMonth = iso(new Date(now.getTime() + 30 * 86_400_000));
  return (
    <Card>
      <h2 className="text-lg font-bold">Abonnement</h2>
      {paid.length + grants.length === 0 ? <p className="mt-1 text-encre-2">Aucun abonnement en cours : offre gratuite.</p> : (
        <ul className="mt-3 space-y-4">
          {paid.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{p.plan.name}</span><Badge tone="ndop">Payé</Badge>
              <span className="text-sm text-encre-2">jusqu'au {day.format(p.currentPeriodEnd!)}{p.school ? ` · ${p.school.name}` : ""}</span>
            </li>
          ))}
          {grants.map((g) => (
            <li key={g.id} className="space-y-3 rounded-xl border border-trait p-3">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{g.plan.name}</span><Badge tone="kola">Offert</Badge>
                <span className="text-sm text-encre-2">jusqu'au {day.format(g.endsAt)}{g.school ? ` · ${g.school.name}` : ""}</span>
              </p>
              <div className="flex flex-wrap items-end gap-4">
                <ActionForm action={changeAccessEndAction} hidden={{ userId, grantId: g.id }} submit="Changer la date" variant="contour" inline>
                  <Field label="Nouvelle date de fin" htmlFor={`fin-${g.id}`}><Input id={`fin-${g.id}`} name="until" type="date" min={min} defaultValue={iso(g.endsAt)} required /></Field>
                </ActionForm>
                <ActionForm action={revokeAccessAction} hidden={{ userId, grantId: g.id }} submit="Retirer" variant="danger" inline />
              </div>
            </li>
          ))}
        </ul>
      )}
      {targets.length === 0 ? <p className="mt-3 text-sm text-encre-3">Ce compte n'a ni élève, ni enfant, ni classe : un abonnement n'y ouvrirait rien.</p> : (
        <div className="mt-5 border-t border-trait pt-4">
          <h3 className="mb-1 font-bold">Offrir un abonnement</h3>
          <p className="mb-3 text-sm text-encre-2">Gratuit pour le compte, et jamais compté dans les recettes.</p>
          <ActionForm action={giveAccessAction} hidden={{ userId, ...(targets.length === 1 ? { target: targets[0]!.value } : {}) }} submit="Offrir">
            {targets.length === 1 ? (
              <p className="text-sm"><span className="font-semibold">En profite :</span> {targets[0]!.label}{targets[0]!.label === "Cet élève" ? "" : ` (${targets[0]!.pupils} aujourd'hui, puis les suivants d'office)`}.</p>
            ) : (
              <Field label="Qui en profite" htmlFor="target">
                <Select id="target" name="target" defaultValue={targets[0]!.value}>{targets.map((t) => <option key={t.value} value={t.value}>{t.label} ({t.pupils})</option>)}</Select>
              </Field>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Formule" htmlFor="grant-plan">
                <Select id="grant-plan" name="planId" defaultValue={plans[0]?.id}>{plans.map((p) => <option key={p.id} value={p.id}>{p.name}{p.isPremium ? " (tout compris)" : ""}</option>)}</Select>
              </Field>
              <Field label="Jusqu'au (inclus)" htmlFor="grant-until"><Input id="grant-until" name="until" type="date" min={min} defaultValue={inOneMonth} required /></Field>
            </div>
          </ActionForm>
        </div>
      )}
    </Card>
  );
}

/** Dans l'espace du parent ou de l'établissement : ce que P2 leur a offert. */
export function GiftNotice({ grants }: { grants: { id: string; endsAt: Date; plan: { name: string } }[] }) {
  return grants.map((g) => (
    <Card key={g.id} className="border-kola-500">
      <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">{g.plan.name}</h2><Badge tone="kola">Offert par P2</Badge></div>
      <p className="mt-1 text-encre-2">Jusqu'au {day.format(g.endsAt)}. Rien à payer, et rien ne se renouvelle tout seul.</p>
    </Card>
  ));
}
