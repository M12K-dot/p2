import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { system } from "@/server/db";
import { schoolBilling } from "@/server/billing/service";
import { grantsFor } from "@/server/billing/grants";
import { GiftNotice } from "@/components/billing/account-access";
import { CheckoutForm } from "@/components/billing/checkout-form";
import { day, dayTime, methodLabel, PaymentBadge, xaf } from "@/components/billing/labels";
import { Badge, Card } from "@/components/ui/card";

export const metadata = { title: "Abonnement de l'établissement" };

export default async function AbonnementEtablissement({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["SCHOOL_ADMIN"] });
  const { id } = await params;
  let d;
  try {
    d = await schoolBilling(system("abonnement établissement : responsable vérifié par le service"), { id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    if (e instanceof ForbiddenError) notFound();
    throw e;
  }
  const current = d.subscriptions.find((x) => x.active);
  const gifts = await grantsFor(system("abonnements offerts : responsable déjà vérifié par schoolBilling"), { schoolId: d.school.id });
  return (
    <div className="space-y-8">
      <header>
        <Link href={`/etablissement/${d.school.id}`} className="text-sm text-encre-3 hover:underline">← {d.school.name}</Link>
        <h1 className="souligne text-3xl font-extrabold">Abonnement de l'établissement</h1>
        <p className="mt-1 max-w-2xl text-encre-2">
          L'abonnement ouvre ce qui est écrit sous la formule à tous les élèves inscrits dans une classe active de l'établissement, pour toute la période.
        </p>
      </header>
      <GiftNotice grants={gifts} />
      {current ? (
        <Card className="border-kola-500">
          <div className="flex items-center gap-2"><h2 className="text-lg font-bold">{current.plan.name}</h2><Badge tone="kola">Actif</Badge></div>
          <p className="mt-1 text-encre-2">Jusqu'au {day.format(current.currentPeriodEnd!)}. Renouveler avant ajoute une année à la suite.</p>
        </Card>
      ) : null}
      <Card className="max-w-2xl">
        <h2 className="mb-3 text-xl font-bold">{current ? "Renouveler" : "Souscrire"}</h2>
        <CheckoutForm plans={d.plans} methods={d.methods} hidden={{ schoolId: d.school.id }} />
      </Card>
      {d.payments.length > 0 ? (
        <section>
          <h2 className="mb-3 text-xl font-bold">Paiements</h2>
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
