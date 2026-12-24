import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { commercialStats } from "@/server/billing/service";
import {
  adminBillingSettingsAction, adminCancelPaymentAction, adminConfirmManualAction, adminCreatePromotionAction, adminTogglePromotionAction, adminUpdatePlanAction,
} from "@/app/actions/billing";
import { ActionForm } from "@/components/forms/action-form";
import { dayTime, methodLabel, xaf } from "@/components/billing/labels";
import { Alert, Badge, Card, Stat } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";

export const metadata = { title: "Commercial" };
export const dynamic = "force-dynamic";
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** Recettes des 12 derniers mois en barres SVG (FCFA encaissés, paiements incomplets exclus). */
function RevenueChart({ months }: { months: { month: string; amount: number; count: number }[] }) {
  if (months.length === 0) return <p className="text-encre-3">Aucun encaissement pour l'instant.</p>;
  const max = Math.max(...months.map((m) => m.amount));
  const w = 44, gap = 12, h = 160;
  return (
    <svg viewBox={`0 0 ${months.length * (w + gap)} ${h + 40}`} className="h-56 w-full max-w-3xl" role="img" aria-label="Recettes mensuelles">
      {months.map((m, i) => {
        const bh = max ? Math.max(3, (m.amount / max) * h) : 3;
        const x = i * (w + gap);
        const [y, mo] = m.month.split("-");
        return (
          <g key={m.month}>
            <title>{`${MONTHS[Number(mo) - 1]} ${y} : ${xaf(m.amount)} (${m.count} paiements)`}</title>
            <rect x={x} y={h - bh} width={w} height={bh} rx={6} className="fill-ndop-500" />
            <rect x={x} y={h - bh} width={w} height={Math.min(6, bh)} rx={3} className="fill-soleil-400" />
            <text x={x + w / 2} y={h + 16} textAnchor="middle" className="fill-encre-3 text-[11px]">{MONTHS[Number(mo) - 1]}</text>
            <text x={x + w / 2} y={h + 32} textAnchor="middle" className="fill-encre-2 font-mono text-[10px]">{Math.round(m.amount / 1000)} k</text>
          </g>
        );
      })}
    </svg>
  );
}

export default async function Commercial() {
  const s = await requireUser({ roles: ["ADMIN"] });
  const d = await commercialStats(system("tableau commercial : administrateur vérifié par le service"), { id: s.user.id, roles: s.user.roles });
  const succeeded = d.totals.SUCCEEDED ?? { count: 0, amount: 0 };
  const year = d.months.reduce((n, m) => n + m.amount, 0);
  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-extrabold">Commercial</h1>
        <p className="text-encre-2">Formules, paiements, codes promotionnels et offre gratuite.</p>
      </header>
      {!d.saspayEnabled ? (
        <Alert tone="attention" title="Mobile Money fermé">
          SASPAY_API_KEY et SASPAY_WEBHOOK_SECRET ne sont pas définies : seuls les paiements hors ligne sont proposés{d.manualInstructions ? "" : ", et ils sont fermés tant que les instructions ci-dessous sont vides"}.
        </Alert>
      ) : null}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Encaissé sur 12 mois" value={xaf(year)} tone="kola" />
        <Stat label="Paiements réussis" value={succeeded.count} tone="ndop" />
        <Stat label="En attente" value={d.pending.length} tone="soleil" />
        <Stat label="Abonnements actifs" value={d.active.reduce((n, a) => n + a.count, 0)} tone="laterite" />
      </section>

      <Card>
        <h2 className="mb-3 text-xl font-bold">Recettes mensuelles</h2>
        <RevenueChart months={d.months} />
      </Card>

      <section>
        <h2 className="mb-3 text-xl font-bold">Paiements en attente</h2>
        {d.pending.length === 0 ? <p className="text-encre-3">Rien en attente.</p> : (
          <ul className="space-y-3">
            {d.pending.map((p) => (
              <li key={p.id}>
                <Card className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/paiement/${p.id}`} className="font-semibold hover:underline">{p.subscription.plan.name}</Link>
                    <span className="font-mono">{xaf(p.amount)}</span>
                    <Badge tone={p.provider === "MANUAL" ? "soleil" : "ndop"}>{methodLabel(p.provider)}</Badge>
                    <span className="text-sm text-encre-3">
                      {p.payer.profile?.displayName ?? p.payer.email ?? "Payeur"}{p.subscription.school ? ` · ${p.subscription.school.name}` : ""} · {dayTime.format(p.createdAt)}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-encre-3">P2-{p.id}</p>
                  <div className="flex flex-wrap gap-6">
                    {p.provider === "MANUAL" ? (
                      <ActionForm action={adminConfirmManualAction} hidden={{ paymentId: p.id }} submit="Valider l'encaissement" inline>
                        <Field label="Montant reçu (FCFA)" htmlFor={`a-${p.id}`}><Input id={`a-${p.id}`} name="amount" inputMode="numeric" required defaultValue={p.amount} className="w-32" /></Field>
                        <Field label="Preuve (référence du dépôt, reçu…)" htmlFor={`n-${p.id}`}><Input id={`n-${p.id}`} name="note" required minLength={3} maxLength={500} /></Field>
                      </ActionForm>
                    ) : null}
                    <ActionForm action={adminCancelPaymentAction} hidden={{ paymentId: p.id }} submit="Annuler" variant="danger" inline />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Formules</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {d.active.map(({ plan, count }) => (
            <Card key={plan.id}>
              <div className="mb-3 flex items-center gap-2">
                <h3 className="font-bold">{plan.code}</h3>
                <Badge tone="gris">{plan.audience === "SCHOOL" ? "Établissement" : "Parent"}</Badge>
                <span className="ml-auto text-sm text-encre-3">{count} actif{count > 1 ? "s" : ""}</span>
              </div>
              <ActionForm action={adminUpdatePlanAction} hidden={{ planId: plan.id }} submit="Enregistrer">
                <Field label="Nom" htmlFor={`pn-${plan.id}`}><Input id={`pn-${plan.id}`} name="name" defaultValue={plan.name} required /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={`Prix (FCFA / ${plan.interval === "YEAR" ? "an" : "mois"})`} htmlFor={`pp-${plan.id}`}><Input id={`pp-${plan.id}`} name="priceAmount" inputMode="numeric" defaultValue={plan.priceAmount} required /></Field>
                  <Field label="Enfants max." htmlFor={`pm-${plan.id}`}><Input id={`pm-${plan.id}`} name="maxStudents" inputMode="numeric" defaultValue={plan.maxStudents ?? ""} /></Field>
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={plan.isActive} /> Proposée à la vente</label>
              </ActionForm>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-xl font-bold">Codes promotionnels</h2>
          {d.promotions.length === 0 ? <p className="mb-3 text-encre-3">Aucun code.</p> : (
            <ul className="mb-4 divide-y divide-trait">
              {d.promotions.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className="font-mono font-semibold">{p.code}</span>
                  <span className="text-sm">{p.percentOff ? `−${p.percentOff} %` : `−${xaf(p.amountOff ?? 0)}`}</span>
                  <span className="text-xs text-encre-3">{p.plan?.name ?? "toutes formules"} · {p.redemptions}{p.maxRedemptions ? `/${p.maxRedemptions}` : ""} utilisés</span>
                  <span className="ml-auto">
                    <ActionForm action={adminTogglePromotionAction} hidden={{ promotionId: p.id, active: String(!p.isActive) }} submit={p.isActive ? "Désactiver" : "Réactiver"} variant="discret" inline />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={adminCreatePromotionAction} submit="Créer le code">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Code" htmlFor="pc"><Input id="pc" name="code" required className="font-mono uppercase" maxLength={30} /></Field>
              <Field label="Formule" htmlFor="pf">
                <Select id="pf" name="planId" defaultValue=""><option value="">Toutes</option>{d.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
              </Field>
              <Field label="Remise en %" htmlFor="pp"><Input id="pp" name="percentOff" inputMode="numeric" /></Field>
              <Field label="ou remise en FCFA" htmlFor="pa"><Input id="pa" name="amountOff" inputMode="numeric" /></Field>
              <Field label="Fin de validité" htmlFor="pe"><Input id="pe" name="endsAt" type="date" /></Field>
              <Field label="Utilisations max." htmlFor="pmax"><Input id="pmax" name="maxRedemptions" inputMode="numeric" /></Field>
            </div>
          </ActionForm>
        </Card>
        <Card>
          <h2 className="mb-3 text-xl font-bold">Offre gratuite et paiement hors ligne</h2>
          <ActionForm action={adminBillingSettingsAction} submit="Enregistrer">
            <Field label="Activités gratuites par jour et par élève" htmlFor="fd" hint="Une réponse d'exercice corrigée ou une partie lancée. 0 ferme l'offre gratuite.">
              <Input id="fd" name="freeDaily" inputMode="numeric" defaultValue={d.freeDaily} required className="w-24" />
            </Field>
            <Field label="Instructions de paiement hors ligne" htmlFor="mi" hint="Affichées au payeur avec sa référence. Vide : le paiement hors ligne n'est pas proposé.">
              <textarea id="mi" name="manualInstructions" defaultValue={d.manualInstructions ?? ""} rows={4} maxLength={1000}
                className="w-full rounded-xl border border-trait bg-white px-3 py-2 focus:border-ndop-500" />
            </Field>
          </ActionForm>
        </Card>
      </section>
    </div>
  );
}
