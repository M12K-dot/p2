import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { system } from "@/server/db";
import { BillingError, paymentView } from "@/server/billing/service";
import { otpAction, refreshPaymentAction } from "@/app/actions/billing";
import { ActionForm } from "@/components/forms/action-form";
import { day, dayTime, methodLabel, PaymentBadge, xaf } from "@/components/billing/labels";
import { Alert, Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";

export const metadata = { title: "Paiement" };
export const dynamic = "force-dynamic";

export default async function Paiement({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["PARENT", "SCHOOL_ADMIN", "ADMIN"] });
  const { id } = await params;
  let p;
  try {
    p = await paymentView(system("suivi d'un paiement : payeur vérifié par le service"), { id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    if (e instanceof ForbiddenError || (e instanceof BillingError && e.status === 404)) notFound();
    throw e;
  }
  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="souligne text-3xl font-extrabold">Paiement</h1>
        <p className="text-encre-2">{p.planName}{p.schoolName ? ` · ${p.schoolName}` : ""}</p>
      </header>
      <Card>
        <dl className="grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-encre-3">Montant</dt><dd className="font-mono font-semibold">{xaf(p.amount)}</dd>
          <dt className="text-encre-3">Moyen</dt><dd>{methodLabel(p.provider)}</dd>
          <dt className="text-encre-3">Référence</dt><dd className="font-mono text-xs break-all">{p.reference}</dd>
          <dt className="text-encre-3">Demandé le</dt><dd>{dayTime.format(p.createdAt)}</dd>
          <dt className="text-encre-3">Statut</dt><dd><PaymentBadge status={p.status} /></dd>
        </dl>
      </Card>

      {p.status === "SUCCEEDED" ? (
        <Alert tone="succes" title="Paiement reçu">
          {p.subscription.status === "ACTIVE" && p.subscription.until ? `L'accès complet est actif jusqu'au ${day.format(p.subscription.until)}.` : "L'équipe vérifie le montant reçu ; vous serez prévenu."}
        </Alert>
      ) : null}
      {p.status === "FAILED" ? <Alert tone="erreur" title="Paiement non abouti">Aucun accès n'a été activé. Vous pouvez refaire une demande.</Alert> : null}
      {p.status === "EXPIRED" || p.status === "CANCELED" ? <Alert tone="attention">Ce paiement n'est plus en attente. Refaites une demande si besoin.</Alert> : null}

      {p.status === "PENDING" && p.provider === "SASPAY" ? (
        <Card className="space-y-4">
          <h2 className="text-lg font-bold">Validez sur votre téléphone</h2>
          <p className="text-encre-2">
            Une demande de paiement a été envoyée à votre numéro. Composez votre code secret Mobile Money sur votre téléphone pour l'accepter.
            Rien n'est débité sans cette validation.
          </p>
          {p.checkoutUrl ? (
            <p><a href={p.checkoutUrl} rel="noopener noreferrer" className="font-semibold text-ndop-700 underline">Terminer sur la page de paiement</a></p>
          ) : null}
          {p.needsOtp ? (
            <ActionForm action={otpAction} hidden={{ paymentId: p.id }} submit="Envoyer le code" inline>
              <Field label="Code reçu par SMS" htmlFor="otp">
                <Input id="otp" name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="\d{4,8}" maxLength={8} required className="font-mono tracking-widest" />
              </Field>
            </ActionForm>
          ) : null}
          <ActionForm action={refreshPaymentAction} hidden={{ paymentId: p.id }} submit="J'ai validé : vérifier" variant="contour" inline />
        </Card>
      ) : null}

      {p.status === "PENDING" && p.provider === "MANUAL" ? (
        <Card className="space-y-3">
          <h2 className="text-lg font-bold">Paiement hors ligne</h2>
          {p.instructions ? <p className="whitespace-pre-line text-encre-2">{p.instructions}</p> : null}
          <p className="text-encre-2">Indiquez cette référence avec votre paiement :</p>
          <p className="rounded-xl bg-craie-2 p-3 text-center font-mono text-sm break-all">{p.reference}</p>
          <p className="text-sm text-encre-3">L'équipe valide le paiement à réception ; l'accès s'active alors et vous recevez une notification.</p>
        </Card>
      ) : null}
    </div>
  );
}
