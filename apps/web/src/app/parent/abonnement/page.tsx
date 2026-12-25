import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { parentBilling } from "@/server/billing/service";
import { grantsFor } from "@/server/billing/grants";
import { GiftNotice } from "@/components/billing/account-access";
import { CheckoutForm } from "@/components/billing/checkout-form";
import { day, dayTime, methodLabel, PaymentBadge, xaf } from "@/components/billing/labels";
import { Alert, Badge, Card } from "@/components/ui/card";

export const metadata = { title: "Abonnement" };

export default async function ParentAbonnement() {
  const s = await requireUser({ roles: ["PARENT"] });
  const db = system("abonnement parent : propriétaire vérifié par le service");
  const [d, gifts] = await Promise.all([parentBilling(db, { id: s.user.id, roles: s.user.roles }), grantsFor(db, { userId: s.user.id })]);
  const nameOf = new Map(d.children.map((c) => [c.id, c.name]));
  const current = d.subscriptions.find((x) => x.active);
  return (
    <div className="space-y-8">
      <header>
        <h1 className="souligne text-3xl font-extrabold">Abonnement</h1>
        <p className="mt-1 max-w-2xl text-encre-2">
          Un abonnement ouvre aux enfants que vous choisissez ce qui est écrit sous chaque formule. Aucun prélèvement automatique :
          pour renouveler, vous refaites une demande et la validez sur votre téléphone.
        </p>
      </header>

      <GiftNotice grants={gifts} />
      {current ? (
        <Card className="border-kola-500">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">{current.plan.name}</h2>
            <Badge tone="kola">Actif</Badge>
          </div>
          <p className="mt-1 text-encre-2">Jusqu'au {day.format(current.currentPeriodEnd!)}, pour {current.seats.map((x) => nameOf.get(x.studentId) ?? "un enfant").join(", ")}.</p>
          <p className="mt-1 text-sm text-encre-3">Renouveler avant cette date ajoute une période à la suite, sans rien perdre.</p>
        </Card>
      ) : null}

      <Card className="max-w-2xl">
        <h2 className="mb-3 text-xl font-bold">{current ? "Renouveler ou modifier" : "Choisir une formule"}</h2>
        {d.children.length === 0 ? (
          <Alert tone="info">
            Associez d'abord un enfant depuis <Link href="/parent" className="font-semibold underline">Mes enfants</Link> : l'abonnement couvre les enfants associés à votre compte.
          </Alert>
        ) : (
          <CheckoutForm plans={d.plans} methods={d.methods}>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-semibold">Enfants couverts</legend>
              {d.children.map((c) => (
                <label key={c.id} className="flex items-center gap-3">
                  <input type="checkbox" name="studentIds" value={c.id} defaultChecked={!current || current.seats.some((x) => x.studentId === c.id)} /> {c.name}
                </label>
              ))}
            </fieldset>
          </CheckoutForm>
        )}
      </Card>

      {d.payments.length > 0 ? (
        <section>
          <h2 className="mb-3 text-xl font-bold">Mes paiements</h2>
          <ul className="divide-y divide-trait rounded-2xl border border-trait bg-white">
            {d.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
                <Link href={`/paiement/${p.id}`} className="font-semibold hover:underline">{p.subscription.plan.name}</Link>
                <span className="font-mono text-sm">{xaf(p.amount)}</span>
                <span className="text-sm text-encre-3">{methodLabel(p.provider)} · {dayTime.format(p.createdAt)}</span>
                <span className="ml-auto"><PaymentBadge status={p.status} underpaid={p.failureReason?.startsWith("underpaid:")} /></span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
