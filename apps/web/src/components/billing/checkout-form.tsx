import type { ReactNode } from "react";
import { checkoutAction } from "@/app/actions/billing";
import { ActionForm } from "@/components/forms/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { newIdempotencyKey } from "@/server/billing/service";

const xaf = new Intl.NumberFormat("fr-CM");

type Plan = { id: string; name: string; priceAmount: number; interval: string; maxStudents: number | null; gains: string[] };

/**
 * Commande d'une formule. Mobile Money : le payeur valide lui-même la demande
 * avec son code secret sur son téléphone ; rien n'est jamais prélevé sans lui.
 * La clé d'idempotence évite un second paiement en cas de double envoi.
 */
export function CheckoutForm({ plans, methods, hidden = {}, children }: {
  plans: Plan[]; methods: { saspay: boolean; manual: boolean }; hidden?: Record<string, string>; children?: ReactNode;
}) {
  if (plans.length === 0) return <p className="text-encre-2">Aucune formule n'est proposée pour l'instant.</p>;
  if (!methods.saspay && !methods.manual) {
    return <p className="text-encre-2">Le paiement en ligne n'est pas encore ouvert. Contactez l'équipe P2 pour activer votre accès.</p>;
  }
  const per = (i: string) => (i === "YEAR" ? "an" : i === "MONTH" ? "mois" : "période");
  return (
    <ActionForm action={checkoutAction} hidden={{ ...hidden, idempotencyKey: newIdempotencyKey() }} submit="Commander" pendingLabel="Envoi de la demande…">
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold">Formule</legend>
        {plans.map((p, i) => (
          <label key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-trait p-3 has-[:checked]:border-ndop-500 has-[:checked]:bg-ndop-50">
            <input type="radio" name="planId" value={p.id} defaultChecked={i === 0} required />
            <span className="font-semibold">{p.name}</span>
            <span className="ml-auto shrink-0 whitespace-nowrap font-semibold tabular-nums">{xaf.format(p.priceAmount)} FCFA / {per(p.interval)}</span>
            {p.gains.length ? <span className="basis-full pl-7 text-sm text-encre-2">{p.gains.join(" · ")}</span> : null}
          </label>
        ))}
      </fieldset>
      {children}
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-semibold">Moyen de paiement</legend>
        {methods.saspay ? (
          <label className="flex items-center gap-3"><input type="radio" name="method" value="SASPAY" defaultChecked required /> Orange Money ou MTN Mobile Money</label>
        ) : null}
        {methods.manual ? (
          <label className="flex items-center gap-3"><input type="radio" name="method" value="MANUAL" defaultChecked={!methods.saspay} required /> Paiement hors ligne (dépôt ou virement, validé par l'équipe)</label>
        ) : null}
      </fieldset>
      {methods.saspay ? (
        <div className="grid gap-3 rounded-xl bg-craie-2 p-3 sm:grid-cols-2">
          <Field label="Numéro Mobile Money" htmlFor="phone" hint="9 chiffres, commence par 6">
            <Input id="phone" name="phone" inputMode="tel" autoComplete="tel-national" placeholder="6XX XX XX XX" maxLength={20} />
          </Field>
          <Field label="Opérateur" htmlFor="network">
            <Select id="network" name="network" defaultValue="">
              <option value="" disabled>Choisir…</option>
              <option value="ORANGE_MONEY">Orange Money</option>
              <option value="MTN_MOMO">MTN Mobile Money</option>
            </Select>
          </Field>
          <label className="flex items-start gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="consent" className="mt-1" />
            <span>Je validerai moi-même ce paiement sur mon téléphone avec mon code secret. Rien n'est prélevé automatiquement : chaque renouvellement est une nouvelle demande.</span>
          </label>
        </div>
      ) : null}
      <Field label="Code promotionnel (facultatif)" htmlFor="promoCode">
        <Input id="promoCode" name="promoCode" autoComplete="off" maxLength={40} className="font-mono uppercase" />
      </Field>
    </ActionForm>
  );
}
