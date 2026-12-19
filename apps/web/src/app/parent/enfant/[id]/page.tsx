import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { studentProgress } from "@/server/accounts/progress";
import { parentUnlinkAction } from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { ProgressView } from "@/components/accounts/progress-view";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Progression" };

export default async function EnfantProgression({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireUser({ roles: ["PARENT"] });
  const { id } = await params;
  let p;
  try {
    p = await studentProgress({ id: s.user.id, roles: s.user.roles }, id);
  } catch (e) {
    // Même réponse pour un enfant d'un autre parent et un identifiant inconnu.
    if (e instanceof ForbiddenError) notFound();
    throw e;
  }
  if (!p) notFound();
  return (
    <div className="space-y-8">
      <Link href="/parent" className="text-sm font-semibold text-ndop-700 hover:underline">← Mes enfants</Link>
      <ProgressView p={p} />
      <Card className="max-w-xl">
        <h2 className="mb-1 text-lg font-bold">Retirer l'association</h2>
        <p className="mb-3 text-sm text-encre-2">Vous ne verrez plus sa progression. Si aucun autre parent n'est associé, son inscription repasse en attente d'accord parental.</p>
        <ActionForm action={parentUnlinkAction} hidden={{ studentId: p.id }} submit="Retirer l'association" variant="danger" />
      </Card>
    </div>
  );
}
